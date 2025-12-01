import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const owner = searchParams.get('owner');
    const repo = searchParams.get('repo');
    const path = searchParams.get('path');
    const ref = searchParams.get('ref');
    if (!owner || !repo || !path) return NextResponse.json({ error: 'owner, repo and path required' }, { status: 400 });

    const headers: Record<string,string> = { Accept: 'application/vnd.github+json' };
    const token = process.env.GITHUB_TOKEN;
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(path)}${ref ? `?ref=${encodeURIComponent(ref)}` : ''}`;
    const res = await fetch(url, { headers });
    if (!res.ok) return NextResponse.json({ error: 'Failed to fetch file content', status: res.status }, { status: res.status });
    const data = await res.json();
    // data.content is base64 encoded
    const encoded = data.content || '';
    let decoded = '';
    try {
      const cleaned = encoded.replace(/\n/g, '');
      decoded = typeof atob === 'function' ? atob(cleaned) : Buffer.from(cleaned, 'base64').toString('utf-8');
    } catch (e) {
      decoded = '';
    }

    return NextResponse.json({ content: decoded, encoding: data.encoding || null, size: data.size || null });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
