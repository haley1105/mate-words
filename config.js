// ─────────────────────────────────────────────────────────────
// MATE WORDS 설정 파일
// README.md의 순서대로 Firebase 프로젝트를 만든 뒤 아래 두 곳을 채우세요.
// firebaseConfig가 null이면 "데모 모드"로 동작합니다(이 브라우저에만 저장).
// ─────────────────────────────────────────────────────────────

// 1) Firebase 콘솔 > 프로젝트 설정 > 내 앱 > SDK 설정 및 구성 에 나오는 값을 붙여넣으세요.
export const firebaseConfig = {
  apiKey: "AIzaSyDjLaUogMw3lS4nWmL0H18H2nZkSI-6-bc",
  authDomain: "mate-words-web.firebaseapp.com",
  projectId: "mate-words-web",
  storageBucket: "mate-words-web.firebasestorage.app",
  messagingSenderId: "772273786265",
  appId: "1:772273786265:web:c50b19d56146911191d708",
  measurementId: "G-YKRTM01XGV"
};
/* 예시:
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "mate-words.firebaseapp.com",
  projectId: "mate-words",
  storageBucket: "mate-words.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/

// 2) 선생님이 로그인할 구글 계정 (여러 명이면 쉼표로 추가).
//    firestore.rules의 GOOGLE 선생님 목록에도 같은 주소를 적어야 합니다.
export const TEACHER_GOOGLE_EMAILS = ['haleycharm464@gmail.com'];

// 3) (예비용) 이름 + 비밀번호로 로그인할 선생님 이름 (여러 명이면 쉼표로 추가).
//    선생님은 로그인 화면에서 이 이름 + 비밀번호(6자 이상)로 들어와요.
//    firestore.rules 파일의 TEACHERS 목록에도 같은 선생님을 적어야 합니다(README 참고).
export const TEACHER_NAMES = ['원장님'];

// (예전 방식) 이메일로 로그인하는 선생님이 있다면 여기에 적어요. 없으면 비워 두세요.
export const TEACHER_EMAILS = [];
