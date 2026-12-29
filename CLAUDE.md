# MATE 학습 관리 사이트 (mate web management)

메이트영수 학원 선생님·학생용 웹사이트. 사용자는 **Haley**예요 (원장님이 아니에요, "Haley"라고 불러요). **한국어**로, 쉬운 말로 이야기해요.

- 실제 사이트: https://haley1105.github.io/mate-words/ (GitHub Pages, `main` 브랜치에 올리면 1~2분 뒤 반영)
- 데모(Claude 아티팩트, 데모 모드): https://claude.ai/artifact/XxgUk4KxEBotvTWuKLr5dg
  - slug `fab86582-c73b-4b08-830f-a870ebb1c977`, 공개(public) 상태 → 올릴 때 `shared_live:"public"`, `artifact_title:"MATE WORDS 데모"` 필요
- 이름·비밀번호 예비 선생님 계정 이름이 "원장님"인 것은 계정 이름일 뿐이에요.
- 나중에 옮길 곳: `ilovematestudy-lab/mate` (학원 홈페이지 저장소). 지금 그 저장소의 `words/index.html`은 이 사이트로 넘겨주는 페이지예요.

## 화면 구성 (선생님)
위쪽 폴더 탭 4개: **TEST · MBEST · WORDS · 관리** (탭마다 색: 파랑 #a0bcfb, 주황 #ffc49c, 초록 #c4f28a, 흰색). 탭 아래 같은 색 띠에 하위 메뉴.
- **TEST**: `test/index.html` = 기존 "메이트 단어시험 진도표"(저장소 `haley1105/mate-test-management`)를 그대로 복사해 iframe으로 열어요.
- **MBEST**: `mbest/index.html` = 기존 "엠베스트 진도 기록"(저장소 `haley1105/embest-records`)을 그대로 복사해 iframe으로 열어요.
  - 두 진도표는 Firebase **mate-test-records**(Google 로그인)를 그대로 써요. 예전 저장소와 같은 기록을 봐요.
  - 앞으로는 이 저장소의 `test/`, `mbest/`만 고쳐요. 예전 두 저장소는 보관용.
- **WORDS**: 단어장(세트·시험 결과). 원래 MATE WORDS 기능.
- **관리**: 학생(학년·반·등원 시간·쓰는 메뉴 스위치), 반(선생님·요일·기본 등원 시간), 방학·일정.
- **예전 진도표에서 가져오기**(관리 → 학생): mate-test-records의 TEST·MBEST 학생을 이름으로 합쳐 명단에 넣어요. 예전 Firebase는 **읽기만** 해요(`store.old`). 맞춰 보는 계산은 `roster.js`, 화면·저장은 `app.js`의 `importView`/`importSave`.
  - 가져온 학생은 `links: {test:[id], mbest:[id]}`로 예전 문서와 이어져서 다시 눌러도 두 번 들어가지 않아요.
  - 처음엔 `login:false`(PIN 없음). 학생 칸에서 PIN을 넣으면 계정이 생기고 문서 id가 계정 번호로 바뀌어요(`makeLogin`).
  - 시험·진도 **기록**은 옮기지 않아요. TEST·MBEST는 아직 자기 명단을 따로 써요.
- **학생에게는 WORDS만 보여 줘요**(Haley 결정, 2026-12-29). 자기에게 배정된 단어만 보이게 유지하고, TEST·MBEST의 진도와 점수는 학생 화면에도, 학생이 읽을 수 있는 문서(`students/{uid}` 등)에도 넣지 않아요.
- 학생 화면은 아직 예전 WORDS 화면 그대로(앞으로 휴대폰용으로 새로 만들 예정).
- Haley가 만든 디자인 시안(캔버스): https://claude.ai/artifact/RPUfrYgdJAzA5uVQb4Nmnm (선생님 화면 6개 + 학생 휴대폰 화면 5개)

## 코드
- 바닐라 JS 모듈 SPA. `index.html` → `app.js`(화면·동작) → `store.js`(데모 localStorage / Firebase) → `config.js`.
- `render()`가 innerHTML로 그리고, 클릭은 `data-a`, 폼은 `data-form`, 변경은 `data-ch`로 받아요. 화면 상태는 `S`, 자료는 `D`.
- 선생님 통합 화면 코드: `app.js`의 "메이트 통합 화면" 부분 (`teacherShell`, `peopleView`, `mateAction`, `mateForm`). CSS는 `style.css` 아래쪽 "메이트 통합 디자인"부터.
- 글꼴: Pretendard(본문), Fredoka(MATE 로고, `fonts/Fredoka-Bold.woff2`), 나눔고딕(단어 목록), 나눔스퀘어라운드(종이 시험지). 모두 `fonts/`에 직접 넣어 둠.
- Firebase(WORDS·관리): 프로젝트 **mate-words-web**. `config.js`에 실제 설정(공개해도 되는 값). **데모용 config로 덮어쓰지 말 것.**
- 선생님 Google 계정: `haleycharm464@gmail.com` (config.js `TEACHER_GOOGLE_EMAILS`, firestore.rules `isGoogleTeacher`).
- `firestore.rules`는 Haley가 Firebase 콘솔에 직접 붙여 넣어야 적용돼요. 규칙을 바꾸면 붙여 넣을 내용을 따로 알려 주기.
- 세트 추가용 가져오기: `imports/index.json` + 팩 파일을 올리면 선생님 화면에 노란 "가져오기" 띠가 떠요.

## 배포 순서
1. 고친 뒤 데모로 먼저 확인: `sh tools/make-demo.sh /tmp/mate-demo` → 그 폴더 파일을 데모 아티팩트에 올리기(patch).
2. Haley가 괜찮다고 하면: `sh tools/stamp.sh` (캐시 방지 버전 붙이기) → commit → push.
3. Haley에게 "Ctrl+Shift+R로 한 번 새로고침" 안내.

## Haley 선호
- 화면을 바꾸면 데모에 바로 반영하고, 따로 시안 그림(PNG)은 보내지 않아도 돼요(요청할 때만).
- 실제 사이트에 올리는 것은 Haley가 "올려줘"라고 할 때.
- 탭: 위 모서리 둥근 사각형, 서로 딱 붙음, 4개가 칸 너비를 똑같이 나눔, 누르면 위로만 조금 올라오고 글씨는 굵기만 진해짐, 고른 탭과 칸 사이 선 없음. 테두리는 진한 회색(#6b6b66).

## 다음 할 일 (제안)
1. 학생 명단 하나로 합치기: 가져오기 버튼은 만들었어요. 남은 일은 관리에서 학생을 넣거나 고치면 TEST·MBEST 명단에도 바로 나오게 잇기(`links` 사용).
2. TEST·MBEST 화면 색·글꼴을 MATE 디자인에 맞추기.
3. 학생 휴대폰 화면(로그인·오늘·시험·단어 공부·내 기록) 새로 만들기. WORDS 내용만 넣어요.
4. WORDS 안쪽 정리(버튼 두 가지로 통일, 상자 안 상자 없애기, 휴대폰에서 교재 고르기 드롭다운).
5. 사이트를 `ilovematestudy-lab/mate`로 옮기기 → 두 Firebase 모두 승인된 도메인에 `ilovematestudy-lab.github.io` 추가 필요.
