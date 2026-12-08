import { Language } from './types.js';

export interface StudioStrings {
  brand: string;
  backHome: string;
  posesHeader: string;
  posingBadge: string;
  readyBadge: string;
  startSession: string;
  retake: string;
  yourHalfReady: string;
  yourHalfReadySub: string;
  sendTheLink: string;
  linkCopied: string;
  yourHalfWaiting: string;
  yourHalfWaitingSub: string;
  liveRoomTitle: string;
  liveRoomSub: string;
  soloModeLabel: string;
  asyncModeLabel: string;
  liveModeLabel: string;
  themeLabel: string;
  songLabel: string;
  cityALabel: string;
  cityBLabel: string;
  demoCameraLabel: string;
  liveCameraLabel: string;
  uploadPhotoLabel: string;
  aiBackgroundLabel: string;
  dateStampLabel: string;
  decoStepTitle: string;
  printNow: string;
  printingLabel: string;
  saveThisStrip: string;
  saveThermalReceipt: string;
  recordRecap: string;
  close: string;
  privacyNote: string;
  joinLiveRoom: string;
  roomCodeLabel: string;
  cameraDeviceLabel: string;
  mirrorLabel: string;
  retryCameraLabel: string;
  frameTemplateLabel: string;
  allFramesLabel: string;
}

const EN_STRINGS: StudioStrings = {
  brand: 'MoriCut',
  backHome: 'Overview',
  posesHeader: '4 POSES\n1 SONG\n2 CITIES',
  posingBadge: 'POSING',
  readyBadge: 'READY',
  startSession: 'Start 4 poses',
  retake: 'RETAKE',
  yourHalfReady: 'YOUR HALF IS READY',
  yourHalfReadySub: "Send this link to your friend. They'll see the pose you left them and finish each photo from their room.",
  sendTheLink: 'SEND THE LINK',
  linkCopied: 'LINK COPIED',
  yourHalfWaiting: 'YOUR HALF IS WAITING',
  yourHalfWaitingSub: 'Pose side-by-side next to your partner. Every frame snaps in step with the track.',
  liveRoomTitle: 'LIVE TWO-CITY ROOM',
  liveRoomSub: 'Sync countdown ticks with your partner in real time over WebSocket.',
  soloModeLabel: 'Solo Strip',
  asyncModeLabel: '2 Cities (?b=link)',
  liveModeLabel: 'Live Room',
  themeLabel: '2026 Theme',
  songLabel: 'Soundtrack & Lyrics',
  cityALabel: 'City A',
  cityBLabel: 'City B',
  demoCameraLabel: 'Studio Demo Portrait',
  liveCameraLabel: 'Live Webcam',
  uploadPhotoLabel: 'Upload Photo',
  aiBackgroundLabel: 'AI Soft Studio Backdrop',
  dateStampLabel: 'Digital Date Stamp',
  decoStepTitle: 'Stickers & Neon Pen',
  printNow: 'Print Strip',
  printingLabel: 'Developing strip in booth dispenser...',
  saveThisStrip: 'SAVE THIS STRIP',
  saveThermalReceipt: 'SAVE 384PX RECEIPT',
  recordRecap: 'SAVE ANIMATED WEBM',
  close: 'CLOSE',
  privacyNote: 'Camera frames stay local until you create a 72h share link.',
  joinLiveRoom: 'Sync Room',
  roomCodeLabel: 'Room code',
  cameraDeviceLabel: 'Camera device (Laptop / External)',
  mirrorLabel: 'Mirror',
  retryCameraLabel: 'Enable Camera',
  frameTemplateLabel: 'Designer Frame Art',
  allFramesLabel: 'Pinterest-Inspired Frames',
};

const ID_STRINGS: StudioStrings = {
  brand: 'MoriCut',
  backHome: 'Beranda',
  posesHeader: '4 POSE\n1 LAGU\n2 KOTA',
  posingBadge: 'POSE',
  readyBadge: 'SIAP',
  startSession: 'Mulai 4 pose',
  retake: 'ULANGI',
  yourHalfReady: 'BAGIANMU SUDAH SIAP',
  yourHalfReadySub: 'Kirim tautan ini ke pasanganmu. Mereka akan melihat pose yang kamu tinggalkan dan melengkapi sisi sebelahnya.',
  sendTheLink: 'KIRIM LINK',
  linkCopied: 'LINK DISALIN',
  yourHalfWaiting: 'PASANGANMU MENUNGGU',
  yourHalfWaitingSub: 'Pose berdampingan dengan foto pasanganmu. Setiap frame diambil mengikuti irama lagu.',
  liveRoomTitle: 'RUANG LIVE 2 KOTA',
  liveRoomSub: 'Sinkronkan hitung mundur secara real-time lewat WebSocket.',
  soloModeLabel: 'Strip Solo',
  asyncModeLabel: '2 Kota (?b=link)',
  liveModeLabel: 'Live Room',
  themeLabel: 'Tema 2026',
  songLabel: 'Lagu & Lirik',
  cityALabel: 'Kota A',
  cityBLabel: 'Kota B',
  demoCameraLabel: 'Potret Demo Studio',
  liveCameraLabel: 'Kamera Live',
  uploadPhotoLabel: 'Unggah Foto',
  aiBackgroundLabel: 'Latar AI Studio',
  dateStampLabel: 'Stempel Tanggal',
  decoStepTitle: 'Stiker & Pena Neon',
  printNow: 'Cetak Strip',
  printingLabel: 'Mencetak strip foto dari mesin booth...',
  saveThisStrip: 'SIMPAN STRIP INI',
  saveThermalReceipt: 'SIMPAN STRUK 384PX',
  recordRecap: 'SIMPAN VIDEO WEBM',
  close: 'TUTUP',
  privacyNote: 'Video kamera diproses lokal hingga Anda membuat tautan berbagi 72 jam.',
  joinLiveRoom: 'Gabung Room',
  roomCodeLabel: 'Kode room',
  cameraDeviceLabel: 'Perangkat Kamera (Laptop / Eksternal)',
  mirrorLabel: 'Cermin',
  retryCameraLabel: 'Aktifkan Kamera',
  frameTemplateLabel: 'Desain Bingkai',
  allFramesLabel: 'Koleksi Bingkai Pilihan',
};

export function getStrings(lang: Language): StudioStrings {
  return lang === 'id' ? ID_STRINGS : EN_STRINGS;
}
