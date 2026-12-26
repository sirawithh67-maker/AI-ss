import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POST } from '../api/classify.mjs';

const send = body => POST(new Request('http://localhost/api/classify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body,
}));

const examples = [
  ['แอร์ห้องเรียน 402 เปิดแล้วมีแต่ลม ไม่เย็นเลย', 'facilities'],
  ['ที่ห้องสมุดเชื่อมต่อ Wi-Fi ได้ แต่เปิดเว็บไม่ได้เลย', 'it'],
  ['ถังขยะข้างโรงอาหารเต็ม มีเศษอาหารตกอยู่รอบถัง', 'cleanliness'],
  ['พบคนแปลกหน้าพยายามงัดรถจักรยานที่ลานจอด', 'safety'],
  ['ขอทราบขั้นตอนเทียบโอนหน่วยกิตจากสถาบันเดิม', 'academic'],
  ['สวัสดีครับมีเรื่องไม่ทราบว่าควรทำอย่างไร', null],
  ['อยากสอบถามรายละเอียดเพิ่มเติม', null],
];

for (const [text, category] of examples) {
  test(text, async () => {
    const response = await send(JSON.stringify({ text }));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.category?.id ?? null, category);
    assert.equal(result.review, category === null);
    assert.equal(result.alternatives.length, 6);
  });
}

test('reject malformed requests and messages outside 10–500 characters', async () => {
  for (const body of ['{', 'null', JSON.stringify({ text: 123 }), JSON.stringify({ text: 'สั้น' }), JSON.stringify({ text: 'ก'.repeat(501) })]) {
    const response = await send(body);
    assert.equal(response.status, 400);
    assert.ok((await response.json()).error);
  }
});
