# Ancient Jungle Adventure — 3D Pose-Controlled Learning Game

เกมการเรียนรู้รายวิชา **คอมพิวเตอร์และการบำรุงรักษา** สร้างด้วย React, TypeScript, Three.js ผ่าน React Three Fiber และ MediaPipe Pose Landmarker

## คุณสมบัติ

- ฉากป่าโบราณ 3D แบบ procedural ไม่ต้องดาวน์โหลดโมเดล 3D ภายนอก
- แท่นบูชาคริสตัล CPU และประตูหินที่เปิดเมื่อผู้เล่นตอบถูก พร้อมการสั่น/เปลี่ยนแสงเมื่อตอบผิด
- คลังข้อสอบ 40 ข้อใน `src/data/questions.json` แบ่ง 5 หมวด พร้อมเฉลยและคำอธิบาย
- สุ่มข้อสอบแบบไม่ซ้ำในหนึ่งรอบ และสุ่มใหม่เมื่อเล่นซ้ำ
- โหมดเมาส์/คีย์บอร์ด และโหมดกล้องตรวจจับท่าทาง
- ยกมือซ้าย = A, ยกสองมือ = B, ยกมือขวา = C; ค้างท่า 1.7 วินาทีเพื่อยืนยัน
- แสดงกล้องและ Skeleton Overlay แบบ Picture-in-Picture
- สลับเป็นเมาส์อัตโนมัติเมื่อไม่พบกล้อง, ไม่ได้รับอนุญาต, ใช้บริบทที่ไม่ปลอดภัย หรือโหลดตัวตรวจจับไม่สำเร็จ
- BGM บรรยากาศเสียงสังเคราะห์และเสียงตอบถูก/ผิดด้วย Web Audio API
- ประมวลผลภาพจากกล้องในเบราว์เซอร์ ไม่ส่งวิดีโอไปยังเซิร์ฟเวอร์

## ความต้องการของระบบ

- Node.js **20.19+ หรือ 22.12+** (แนะนำ Node 22 LTS)
- npm
- เบราว์เซอร์สมัยใหม่ เช่น Chrome หรือ Edge
- โหมดกล้องต้องเปิดผ่าน `localhost` หรือ HTTPS และผู้เล่นต้องอนุญาตสิทธิ์กล้อง
- ควรใช้ห้องที่มีแสงเพียงพอและตั้งกล้องให้เห็นช่วงไหล่กับข้อมือทั้งสองข้าง

## เริ่มต้นใช้งาน

```bash
npm install
npm run dev
```

เปิด URL ที่ Vite แสดง (ปกติคือ `http://localhost:5173`) หากต้องการใช้กล้องให้กดเลือก **กล้อง / ท่าทาง** แล้วเริ่มเกม จากนั้นอนุญาตการเข้าถึงกล้อง

ตรวจสอบ production build:

```bash
npm run build
npm run preview
```

## โครงสร้างไฟล์

```text
ancient-jungle-webar/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig.json
├─ tsconfig.app.json
├─ tsconfig.node.json
├─ README.md
└─ src/
   ├─ main.tsx
   ├─ App.tsx
   ├─ index.css
   ├─ data/
   │  └─ questions.json
   ├─ types/
   │  └─ game.ts
   ├─ lib/
   │  └─ game.ts
   ├─ hooks/
   │  ├─ usePoseController.ts
   │  └─ useJungleAudio.ts
   └─ components/
      ├─ JungleScene.tsx
      └─ CameraPreview.tsx
```

## ปรับแต่งคลังคำถาม

แก้ไข `src/data/questions.json` โดยคงรูปแบบต่อไปนี้:

```json
{
  "id": 41,
  "category": "หัวข้อคำถาม",
  "question": "ข้อความคำถาม",
  "choices": {
    "A": "ตัวเลือก A",
    "B": "ตัวเลือก B",
    "C": "ตัวเลือก C"
  },
  "correctAnswer": "B",
  "explanation": "คำอธิบายเฉลย"
}
```

ระบบปัจจุบันตั้งค่า UI ไว้ที่ 40 ข้อ หากเพิ่มหรือลดจำนวนข้อ ต้องปรับข้อความ `/ 40`, `/ 40` ใน HUD และส่วนสรุปคะแนนใน `App.tsx` ให้ดึงจาก `QUESTION_BANK.length` ทั้งหมด

## หลักการตรวจจับท่าทาง

ใช้ Pose Landmarker landmarks:

- 11 = Left Shoulder, 12 = Right Shoulder
- 15 = Left Wrist, 16 = Right Wrist
- ข้อมืออยู่สูงกว่าไหล่เกิน threshold 0.10 ในพิกัดภาพถือว่ายกมือ
- ยกสองมือพร้อมกันจะถูกตรวจเป็น B ก่อน A/C
- ต้องตรวจพบ gesture เดิมต่อเนื่อง 1,700 ms ก่อนส่งคำตอบ และต้องลดมือลงก่อนจึงจะตรวจ gesture รอบใหม่
- ลองใช้ GPU ก่อน หาก backend ไม่รองรับจะลอง CPU

## ขอบเขตและข้อควรทราบ

1. ระบบนี้เป็น **เกม 3D บนเว็บที่ควบคุมด้วยท่าทางผ่านเว็บแคม** ไม่ใช่ AR แบบวางวัตถุลงบนพื้นจริงด้วย WebXR hit-test หรือ marker tracking
2. โมเดล Pose และ WebAssembly ถูกโหลดจาก CDN/Google Cloud ในครั้งแรก จึงต้องเชื่อมต่ออินเทอร์เน็ตขณะเริ่มโหมดกล้อง แม้การประมวลผลภาพจะเกิดในอุปกรณ์ของผู้เล่น
3. MediaPipe ประมวลผลภาพบนอุปกรณ์ แต่แพ็กเกจอาจส่ง usage/performance metrics ตามนโยบาย MediaPipe; ควรแจ้งผู้เล่นตามนโยบายความเป็นส่วนตัวของสถานศึกษา
4. การตรวจจับอาจคลาดเคลื่อนเมื่อแขนถูกบัง ผู้เล่นอยู่นอกเฟรม แสงน้อย หรือกล้องกลับซ้าย-ขวาไม่ตรงกับการรับรู้ของผู้เล่น จึงมี Mouse Fallback เสมอ
5. เสียง BGM และเอฟเฟกต์ในตัวอย่างเป็นเสียงสังเคราะห์จาก Web Audio API หากต้องการเสียงป่าจริง ควรเพิ่มไฟล์เสียงที่มีสิทธิ์ใช้งานใน `public/audio/`
6. Geometry ของฉาก 3D เป็น procedural placeholder ที่ตั้งใจให้แก้ไข/แทนที่ด้วย GLB assets ได้ภายหลัง

## เทคโนโลยี

- React 19 + TypeScript + Vite
- Three.js + React Three Fiber + Drei
- MediaPipe Tasks Vision Pose Landmarker
- Tailwind CSS v4 + custom CSS
- Web Audio API
