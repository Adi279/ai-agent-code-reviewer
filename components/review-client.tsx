"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CodeReview } from "./code-review";
import { FileContent } from "./file-content";
import { Badge } from "./ui/badge";

export function ReviewClient({
  files,
  selectedFile,
  file: currentFile,
}: {
  files: string[];
  selectedFile: { content?: string; error?: string };
  file: string;
}) {
  const [githubUser, setGithubUser] = useState<string | null>(null);
  const [repos, setRepos] = useState<Array<any>>([]);
  const [reposError, setReposError] = useState<string | null>(null);
  const [reposLoading, setReposLoading] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
  const [repoFiles, setRepoFiles] = useState<string[] | null>(null);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoOwner, setRepoOwner] = useState<string | null>(null);
  const [repoName, setRepoName] = useState<string | null>(null);
  const [repoBranch, setRepoBranch] = useState<string | null>(null);
  const [clientSelectedPath, setClientSelectedPath] = useState<string | null>(null);
  const [clientFileContent, setClientFileContent] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);

  // internal files state (start from props.files but allow override when a repo is selected)
  const [filesState, setFilesState] = useState<string[]>(files);
  const [review, setReview] = useState<string>("");
  const [highlightedLines, setHighlightedLines] = useState<number[]>([]);
  const [lineComments, setLineComments] = useState<Record<number, string>>({});
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [showDialog, setShowDialog] = useState(false);

  // GitHub connect UI state (persisted in localStorage so refresh keeps connection)
  const [githubConnected, setGithubConnected] = useState(false);
  useEffect(() => {
    // Reset review state when file changes
    setReview("");
    setHighlightedLines([]);
    setLineComments({});
    setSelectedLine(null);
    setShowDialog(false);
  }, [currentFile]);

  // load persisted GitHub connection from localStorage (client-only)
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem("gh_connected");
        const savedUser = window.localStorage.getItem("gh_user");
        if (saved === "true" && savedUser) {
          setGithubConnected(true);
          setGithubUser(savedUser);
          // attempt to preload repos for a better UX
          (async () => {
            try {
              setReposLoading(true);
              const res = await fetch(`/api/github/repos?username=${encodeURIComponent(savedUser)}`);
              if (!res.ok) throw new Error("Failed to fetch repos");
              const data = await res.json();
              setRepos(data || []);
            } catch (e) {
              // ignore: still connected
              setRepos([]);
            } finally {
              setReposLoading(false);
            }
          })();
        }
      }
    } catch (e) {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (review) {
      const lines = new Set<number>();
      const comments: Record<number, string> = {};

      // Patterns to match line numbers in the review
      const lineNumberPatterns = [
        /Line\s+(\d+)-(\d+):/g, // Matches "Line 1-5:"
        /Line\s+(\d+):/g, // Matches "Line 1:"
        /^\s*(\d+)\.\s+/gm, // Matches "1. " at start of line
        /^\s*(\d+)\)\s+/gm, // Matches "1) " at start of line
        /^\s*(\d+)\s+/gm, // Matches "1 " at start of line
        /line\s+(\d+)/gi, // Matches "line 1" (case insensitive)
        /lines?\s+(\d+)(?:\s*-\s*(\d+))?/gi, // Matches "line 1" or "lines 1-5"
      ];

      for (const pattern of lineNumberPatterns) {
        let match;
        while ((match = pattern.exec(review)) !== null) {
          if (match[1] && match[2]) {
            // Handle line ranges (e.g., "lines 1-5")
            const startLine = parseInt(match[1]);
            const endLine = parseInt(match[2]);
            if (!isNaN(startLine) && !isNaN(endLine)) {
              for (let i = startLine; i <= endLine; i++) {
                lines.add(i);
                // Extract the comment text after the line number
                const commentStart = match.index + match[0].length;
                const nextSectionMatch = review
                  .slice(commentStart)
                  .match(
                    /^[^\n]+(?:\n(?!\d+\.|\d+\)|\d+\s|Line\s+\d|line\s+\d)[^\n]*)*/
                  );
                if (nextSectionMatch) {
                  comments[i] = nextSectionMatch[0].trim();
                }
              }
            }
          } else if (match[1]) {
            // Handle single line (e.g., "line 1")
            const lineNumber = parseInt(match[1]);
            if (!isNaN(lineNumber)) {
              lines.add(lineNumber);
              const commentStart = match.index + match[0].length;
              const nextSectionMatch = review
                .slice(commentStart)
                .match(
                  /^[^\n]+(?:\n(?!\d+\.|\d+\)|\d+\s|Line\s+\d|line\s+\d)[^\n]*)*/
                );
              if (nextSectionMatch) {
                comments[lineNumber] = nextSectionMatch[0].trim();
              }
            }
          }
        }
      }

      setHighlightedLines(Array.from(lines).sort((a, b) => a - b));
      setLineComments(comments);
    }
  }, [review]);

  // keep filesState in sync with incoming props when not showing repo files
  useEffect(() => {
    if (!repoFiles) {
      setFilesState(files);
    }
  }, [files, repoFiles]);

  useEffect(() => {
    // when a repo is selected, fetch its files
    const fetchRepoFiles = async (owner: string, repo: string) => {
      try {
        setRepoLoading(true);
        // get default branch
        const metaRes = await fetch(`/api/github/repos?username=${encodeURIComponent(owner)}`);
        if (!metaRes.ok) throw new Error("Failed to fetch repo metadata");
        const all = await metaRes.json();
        // find the repo entry by name
        const meta = (all || []).find((r: any) => r.name === repo) || {};
        const branch = meta.default_branch || "main";
        setRepoBranch(branch);
        setRepoOwner(owner);
        setRepoName(repo);

        // fetch tree recursively
        const treeRes = await fetch(
          `/api/github/tree?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}&branch=${encodeURIComponent(branch)}`
        );
        if (!treeRes.ok) throw new Error("Failed to fetch repo tree");
        const tree = await treeRes.json();
        const filePaths: string[] = (tree.tree || [])
          .filter((t: any) => t.type === "blob")
          .map((t: any) => t.path);

        setRepoFiles(filePaths);
        setFilesState(filePaths);
      } catch (e) {
        console.error("Error fetching repo files:", e);
        setRepoFiles([]);
        setFilesState([]);
      } finally {
        setRepoLoading(false);
      }
    };

    if (selectedRepo && githubUser) {
      // selectedRepo may be full repo name or repo name; ensure owner and repo
      // if selectedRepo contains "/" assume full name
      const [owner, repo] = selectedRepo.includes("/")
        ? selectedRepo.split("/")
        : [githubUser, selectedRepo];
      fetchRepoFiles(owner, repo);
    }
  }, [selectedRepo, githubUser]);

  const handleSelectRepoFile = async (path: string) => {
    if (!repoOwner || !repoName) return;
    try {
      setClientSelectedPath(path);
      setFileLoading(true);
      const res = await fetch(
        `/api/github/file?owner=${encodeURIComponent(repoOwner)}&repo=${encodeURIComponent(repoName)}&path=${encodeURIComponent(
          path
        )}${repoBranch ? `&ref=${encodeURIComponent(repoBranch)}` : ""}`
      );
      if (!res.ok) throw new Error("Failed to fetch file content");
      const data = await res.json();
      // the API route returns decoded file content as `content`
      const decoded = data.content || "";
      setClientFileContent(decoded);
    } catch (e) {
      console.error("Error fetching file content:", e);
      setClientFileContent("");
    } finally {
      setFileLoading(false);
    }
  };

  const handleLineClick = (lineNumber: number, _e?: any) => {
    setSelectedLine(lineNumber);
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setSelectedLine(null);
  };

  return (
    <div className='grid grid-cols-1 lg:grid-cols-4 gap-6'>
      <Card className='border-2 border-pink-200'>
        <CardHeader>
          <div className='flex flex-col gap-3 w-full'>
            <div>
              <CardTitle>ᛋ Project Files</CardTitle>
              <CardDescription className='w-full text-sm break-words leading-relaxed'>
                Select a file to review. I&apos;ll give you a detailed analysis of
                the code, including security vulnerabilities, code style, and
                performance optimizations.
              </CardDescription>
            </div>

            <div className='flex items-center justify-center gap-4 w-full'>
              {/* Back button placed between description and avatar */}
              {selectedRepo ? (
                <button
                  aria-label='Back to repos'
                  onClick={() => {
                    setSelectedRepo(null);
                    setRepoFiles(null);
                    setFilesState(files);
                    setClientSelectedPath(null);
                    setClientFileContent(null);
                    setRepoBranch(null);
                    setRepoOwner(null);
                    setRepoName(null);
                  }}
                  className='text-sm px-3 py-1 rounded-md bg-accent/20 hover:bg-accent/30'
                >
                  Back
                </button>
              ) : null}

              {/* GitHub avatar + disconnect placed in the center row */}
              {githubConnected && githubUser ? (
                <div className='flex items-center gap-3 bg-transparent'>
                  <img
                    src={`https://github.com/${githubUser}.png`}
                    alt={githubUser}
                    className='h-10 w-10 rounded-full border'
                    style={{ boxShadow: '0 0 0 4px rgba(255,255,255,0.8)' }}
                  />
                  <div className='flex flex-col items-center'>
                    <span className='text-sm font-medium'>{githubUser}</span>
                    <span className='text-xs text-muted-foreground'>Connected</span>
                  </div>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => {
                      try {
                        if (typeof window !== "undefined") {
                          window.localStorage.removeItem("gh_connected");
                          window.localStorage.removeItem("gh_user");
                        }
                      } catch (e) {
                        // ignore storage errors
                      }
                      setGithubConnected(false);
                      setGithubUser(null);
                      setRepos([]);
                      setSelectedRepo(null);
                      setRepoFiles(null);
                      setFilesState(files);
                    }}
                  >
                    Disconnect
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <CardContent className='flex-1'>
          <div className='h-[650px]'>
            <ScrollArea className='h-full'>
              <div className='space-y-2'>
                {/* If not connected, center the GitHub connect button */}
                {!githubConnected ? (
                  <div className='h-full flex items-center justify-center'>
                    <Button
                      variant='default'
                      size='lg'
                      onClick={async () => {
                        const username = window.prompt(
                          "Enter your GitHub username to connect (UI-only placeholder):"
                        );
                        if (!username) return;
                        const trimmed = username.trim();
                        setGithubUser(trimmed);
                        setGithubConnected(true);
                        try {
                          if (typeof window !== "undefined") {
                            window.localStorage.setItem("gh_connected", "true");
                            window.localStorage.setItem("gh_user", trimmed);
                          }
                        } catch (e) {
                          // ignore storage errors
                        }
                        // fetch public repos for the username
                        try {
                          setReposLoading(true);
                          setReposError(null);
                          const res = await fetch(
                            `/api/github/repos?username=${encodeURIComponent(
                              username.trim()
                            )}`
                          );
                          if (!res.ok) {
                            let body: any = null;
                            try { body = await res.text(); } catch (e) { body = null; }
                            throw new Error(`Failed to fetch repos: ${res.status} ${res.statusText} ${body ? `- ${body}` : ''}`);
                          }
                          const data = await res.json();
                          setRepos(data || []);
                        } catch (e) {
                          console.error("Failed to load repos:", e);
                          setRepos([]);
                          setReposError(String(e));
                        } finally {
                          setReposLoading(false);
                        }
                      }}
                    >
                      <svg
                        xmlns='http://www.w3.org/2000/svg'
                        viewBox='0 0 24 24'
                        fill='currentColor'
                        className='h-5 w-5 mr-2'
                      >
                        <path d='M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.387.6.113.82-.263.82-.583 0-.288-.01-1.05-.016-2.06-3.338.726-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.757-1.333-1.757-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.238 1.84 1.238 1.07 1.834 2.807 1.304 3.492.997.108-.775.42-1.305.763-1.605-2.665-.303-5.466-1.333-5.466-5.933 0-1.31.467-2.38 1.235-3.22-.124-.303-.535-1.523.117-3.176 0 0 1.008-.322 3.301 1.23a11.5 11.5 0 013.003-.403c1.02.005 2.046.138 3.003.403 2.292-1.552 3.297-1.23 3.297-1.23.653 1.653.243 2.873.12 3.176.77.84 1.233 1.91 1.233 3.22 0 4.61-2.805 5.625-5.478 5.922.43.37.814 1.1.814 2.22 0 1.604-.015 2.896-.015 3.293 0 .323.217.7.825.58C20.565 21.796 24 17.298 24 12c0-6.63-5.37-12-12-12z' />
                      </svg>
                      Connect GitHub
                    </Button>
                  </div>
                ) : (
                  // connected: show either repo list (when none selected) or files for selected repo
                  <div>
                    {/* Header avatar + disconnect moved into the Card header to avoid duplication and clipping. */}

                    {!selectedRepo ? (
                      <div className='mb-3'>
                        <div className='text-sm mb-2 font-medium'>Select a repository</div>
                        {reposLoading ? (
                          <div>Loading repos...</div>
                        ) : reposError ? (
                          <div className='text-sm text-red-600'>Error loading repos: {reposError}</div>
                        ) : repos.length === 0 ? (
                          <div className='text-muted-foreground'>No public repositories found.</div>
                        ) : (
                          <div className='space-y-2'>
                            {repos.map((r: any) => (
                              <div key={r.full_name}>
                                <button
                                  className={cn(
                                    "w-full text-left p-2 rounded hover:bg-accent/30",
                                    selectedRepo === r.full_name &&
                                      "bg-accent/40 font-semibold"
                                  )}
                                  onClick={() => setSelectedRepo(r.full_name)}
                                >
                                  <div className='flex items-center justify-between'>
                                    <div>
                                      <div className='font-medium'>{r.name}</div>
                                      <div className='text-xs text-muted-foreground'>
                                        {r.description}
                                      </div>
                                    </div>
                                    <div className='text-xs text-muted-foreground'>{r.private ? 'Private' : 'Public'}</div>
                                  </div>
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <div className='text-sm mb-2 font-medium'>Files</div>
                        {repoLoading ? (
                          <div>Loading files...</div>
                        ) : repoFiles && repoFiles.length === 0 ? (
                          <div className='text-muted-foreground'>No files in repo.</div>
                        ) : (
                          <div className='space-y-2'>
                            {filesState.length === 0 ? (
                              <p className='text-muted-foreground'>Loading files...</p>
                            ) : (
                              filesState.map((filePath) => (
                                <div
                                  key={filePath}
                                  className={`p-4 rounded-lg cursor-pointer transition-colors`}
                                >
                                  <button
                                    onClick={() => handleSelectRepoFile(filePath)}
                                    className='w-full text-left'
                                  >
                                    <div className='flex items-center justify-between'>
                                      <span
                                        className={cn(
                                          "font-mono",
                                          (clientSelectedPath === filePath || filePath === currentFile) && "text-purple-600 font-bold"
                                        )}
                                      >
                                        {filePath}
                                      </span>
                                      {(clientSelectedPath === filePath || filePath === currentFile) && (
                                        <Badge className='bg-purple-600/10 text-purple-600'>
                                          Selected
                                        </Badge>
                                      )}
                                    </div>
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      <FileContent
        selectedFile={clientSelectedPath ?? currentFile}
        fileContent={
          clientSelectedPath
            ? fileLoading
              ? ""
              : clientFileContent ?? ""
            : selectedFile.content || ""
        }
        highlightedLines={highlightedLines}
        lineComments={lineComments}
        onLineClick={handleLineClick}
        setReview={setReview}
        showDialog={showDialog}
        selectedLine={selectedLine}
        onCloseDialog={handleCloseDialog}
      />

      <CodeReview review={review} />
    </div>
  );
}