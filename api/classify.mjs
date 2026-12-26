import { classify } from '../lib/classify.mjs';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'รูปแบบ JSON ไม่ถูกต้อง' }, { status: 400 });
  }
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (text.length < 10 || text.length > 500) {
    return Response.json({ error: 'กรอกข้อความความยาว 10–500 ตัวอักษร' }, { status: 400 });
  }
  return Response.json(classify(text), { headers: { 'Cache-Control': 'no-store' } });
}
