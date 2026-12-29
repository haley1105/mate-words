# MATE 학습 관리 사이트 (mate web management)

메이트영수 학원 선생님·학생용 웹사이트. 사용자는 **Haley**예요 (원장님이 아니에요, "Haley"라고 불러요). **한국어**로, 쉬운 말로 이야기해요.

- 실제 사이트: https://haley1105.github.io/mate-words/ (GitHub Pages, `main` 브랜치에 올리면 1~2분 뒤 반영)
- 데모(Claude 아티팩트, 데모 모드): https://claude.ai/artifact/XxgUk4KxEBotvTWuKLr5dg
  - slug `fab86582-c73b-4b08-830f-a870ebb1c977`, 공개(public) 상태 → 올릴 때 `shared_live:"public"`, `artifact_title:"MATE WORDS 데모"` 필요
- 이름·비밀번호 예비 선생님 계정 이름이 "원장님"인 것은 계정 이름일 뿐이에요.
- 나중에 옮길 곳: `ilovematestudy-lab/mate` (학원 홈페이지 저장소). 지금 그 저장소의 `words/index.html`은 이 사이트로 넘겨주는 페이지예요.

## 화면 구성 (선생님)
위쪽 탭: **Today(오늘, 데모만) · Test(단어시험) · Words · Mbest(엠베스트) · 관리(학생·반)**. 고른 탭은 아래 제목 띠와 이어지고, 하위 메뉴는 띠 오른쪽에 있어요. **오늘** 탭은 아직 데모에만 있어요(실제 기록과 이어지지 않음).
- 데모 전용 파일 `demo.js`: 예시 학생·세트·시험 넣기(`seed`) + 오늘·단어시험·엠베스트 예시 화면(`board`, 기록은 저장 안 됨). 실제 사이트는 이 파일을 불러오지 않아요.
  - 예시 기록은 학생마다 교재(`s.books`)·과목(`s.sb`)에 이어져요. Test 기록 `R`(일일테스트 `DT`, 추가 시험 `XT`), Mbest 기록 `M`(하루만 넣기·빼기 `ONE`). Today와 Test·Mbest가 같은 기록을 봐요.
  - Today: 학생마다 한 줄 표(`tcell`, CSS `.tdy`, Haley가 고른 시안 2-1). 바탕은 모두 흰색이고 끝난 칸 구석에만 작은 색 체크, 결석은 빨간 글자. 표 제목(Test·Mbest·숙제)은 가운데, 개수 없이 19px 700, 글자 아래쪽에 끝이 둥근 형광펜 밑줄. 띠 오른쪽에서 시간별(등원 시간)·학년별로 바꿔 봐요. 수업·숙제가 없으면 비워 둬요("없음"이라고 쓰지 않기). 색을 많이 칠하지 않기.
  - 숙제(`homework`)는 선생님이 누르지 않아요. 선생님이 낸 Words 시험을 학생이 사이트에서 보면 저절로 체크되고 점수가 나와요(일주일 안에 낸 것 + 한 달 안에 냈는데 아직 안 본 것).
  - Test: 오늘 시험(날짜 넘기기, 학생별은 시험 2개를 한 줄에, 교재별은 왼쪽 교재·오른쪽 학생), 진도 설정(교재 추가·수정 창 `bookDialog`/`saveBook`: 종류 문장·단어·교재 여러 개, 한 번에 볼 양 `step`·다시 볼 양으로 4–5 다음 5–6), 기록(위는 반 전체 표, 학생 이름을 누르면 아래에 그 학생의 교재별 기록).
  - Mbest: 진도(일주일만, 학년 순서 + 위쪽 학년 고르기, "전체"에서만 이름 아래 작게 학년. 빈 칸을 누르면 그날 안 오는 학생도 기록. 과목 아이콘 `bdg` + 책 이름, 누르면 그 책 기록 창), 학생 이름을 누르면 진도 수정 창(`B.st`: 6과목, 과목마다 책 여러 권, `saveStu`), 과목 설정, 수업 시간표, 기록(월별). 단위와 암기·문제 이름은 직접 적어요. 쉬는 날과 학생 명단은 관리 탭 것을 따라가고 Mbest에 따로 만들지 않아요.
  - 두 탭의 규칙은 예전 진도표 아티팩트(Test `X2jhbcEvTEA8Ba8GybA3wH`, Mbest `5PDmBABFXmhnTyi1P3Ckoq`)와 맞췄어요.
- **TEST**: `test/index.html` = 기존 "메이트 단어시험 진도표"(저장소 `haley1105/mate-test-management`)를 그대로 복사해 iframe으로 열어요.
- **MBEST**: `mbest/index.html` = 기존 "엠베스트 진도 기록"(저장소 `haley1105/embest-records`)을 그대로 복사해 iframe으로 열어요.
  - 두 진도표는 Firebase **mate-test-records**(Google 로그인)를 그대로 써요. 예전 저장소와 같은 기록을 봐요.
  - 앞으로는 이 저장소의 `test/`, `mbest/`만 고쳐요. 예전 두 저장소는 보관용.
- **WORDS**: 단어장(세트·시험 결과·틀린 단어). 시험 결과(`classPanel`)는 학생별(진도·최근 시험·틀린 단어 한 줄, 이름을 누르면 아래에 자세히 `resOne`, 세트별 진도는 교재마다 작은 칸 `setTiles`)·세트 진도·시험별로 나누고, 학생 추가·세트 배정은 "반 설정"에 있어요. 틀린 단어(`wrongView`)는 선생님이 낸 시험의 답을 모아 학생마다 틀린 단어를 보여 주고, 학생마다 자기 단어로 시험(`tests`에 `wrong:true`, `studentIds:[학생]`)을 내요. 혼자 공부하다 모른 단어(암기 "몰라요", 연습에서 틀림)는 `progress`의 `miss`에 세어 두고(`missOf`), "모을 단어"(모두·틀린 단어(시험)·모른 단어(공부))로 골라 시험을 내요. 지금은 단어만 다시 내고 문장은 뺐어요(Haley). 원래 MATE WORDS 기능.
- 문장 시험은 늘 순서 배열이에요(Haley). 문장 시험 화면에는 유형·문제 방향 고르기를 안 보여 줘요(세트 화면의 문제 방향은 암기·리콜에 써서 남김).
- 단어 시험 화면(`quizView`) 아래쪽: "세트마다 온라인 시험 내기"(`createEachTests`, 결과는 시험 결과 → 시험별)와 맨 아래 "만든 시험지"(`madePapers`). 종이 시험지를 만들면(하나로·세트마다 따로 `eachPapers`) 저장돼요: `tests`에 `paper:true, classIds:[]`(학생은 못 읽음, 규칙 그대로), 문제 순서까지 `data`에 글자로. 여러 개 골라 문제지·답지를 한 번에 인쇄하거나 삭제해요. 문제지를 인쇄할 때마다 문제가 새로 섞여 저장되고(`printPaper`·`remix`), 답지만 인쇄하면 안 섞어서 마지막 문제지와 맞아요. 문항 수·유형은 아래로 펼쳐지는 고르기(`dropPick`).
- 종이 시험지(`makePaper`→`paperPages`, 모양은 `PAPER_CSS`): Haley가 고른 시안 1(학원 홈페이지 "Mate." 로고, 반·이름·날짜·점수 칸, 표). 동그라미 없음, 영어 단어 가운데. 기본은 단어 2단(한 쪽 50개, `WORD_ROWS`)·문장 1단. 3·4단은 단어 아래에 답 칸. 시안 화면: https://claude.ai/artifact/DC1RYaHySzjRUs44do8J6D
- 문장 순서 배열(`order.js`): 문장을 문법 단위 묶음(보통 3~7낱말)으로 나누고 묶음 안에서만 섞어요. 묶음 끝 쉼표는 괄호 밖에. 문법 이름은 어디에도 보여 주지 않아요(Haley). 선생님은 세트 수정 아래 "배열 묶음"(`groupEdit`)에서 낱말을 눌러 고치고, 고친 것만 `gs`(묶음마다 낱말 수)로 저장돼요(글 상자에는 괄호로). 시험에는 `orderPart`로 함께 넣어요.
- **관리**: 학생(학년·반·등원 시간·쓰는 메뉴 스위치), 반(선생님·요일·기본 등원 시간), 방학·일정(월 달력, `peopleHolidays`. 날짜 칸을 누르면 열리는 "일정 추가" 창 `calForm`에 모아 둠).
- **예전 진도표에서 가져오기**(관리 → 학생): mate-test-records의 TEST·MBEST 학생을 이름으로 합쳐 명단에 넣어요. 예전 Firebase는 **읽기만** 해요(`store.old`). 맞춰 보는 계산은 `roster.js`, 화면·저장은 `app.js`의 `importView`/`importSave`.
  - 가져온 학생은 `links: {test:[id], mbest:[id]}`로 예전 문서와 이어져서 다시 눌러도 두 번 들어가지 않아요.
  - 처음엔 `login:false`(PIN 없음). 학생 칸에서 PIN을 넣으면 계정이 생기고 문서 id가 계정 번호로 바뀌어요(`makeLogin`).
  - 시험·진도 **기록**은 옮기지 않아요. TEST·MBEST는 아직 자기 명단을 따로 써요.
- **학생에게는 WORDS만 보여 줘요**(Haley 결정, 2026-12-29). 자기에게 배정된 단어만 보이게 유지하고, TEST·MBEST의 진도와 점수는 학생 화면에도, 학생이 읽을 수 있는 문서(`students/{uid}` 등)에도 넣지 않아요.
- 데모에는 위쪽에 "학생 화면"·"선생님 화면" 버튼이 있어서 로그아웃 없이 오가요(`demo-as`, 예시 학생 노은결. 실제 사이트에는 안 나와요).
- 학생 화면(`studentShell`): 단어·시험 두 메뉴가 늘 위쪽에 있어요(뒤로 가기 버튼 없이 이 메뉴로 돌아가요). "복습 시작하기"는 여러 세트의 오늘 복습할 단어를 모아 카드로 봐요(`startReview`). 복습할 단어가 없으면 이 칸을 아예 안 보여 줘요. 학생이 세트에서 스스로 보는 테스트는 문항 수를 고르지 않고 항상 세트 전체예요. 공부하던 자리는 그 기기에 저장돼요(`keepStudy`/`pausedStudy`: 세트·방법·설정마다 따로, 낸 시험은 시험마다). 다시 누르면 이어서 하고 "처음부터"로 새로 시작해요. 글자를 쓰는 문제는 휴대폰에서 단어와 답 칸을 위쪽에 둬요(`.typing`, `keepWord`). 답 칸이 있는 흰 카드를 자판 바로 위까지 채워요(`spreadTyping`).
- Haley가 만든 디자인 시안(캔버스): https://claude.ai/artifact/RPUfrYgdJAzA5uVQb4Nmnm (선생님 화면 6개 + 학생 휴대폰 화면 5개)

## 코드
- 바닐라 JS 모듈 SPA. `index.html` → `app.js`(화면·동작, 문장 묶음은 `order.js`) → `store.js`(데모 localStorage / Firebase) → `config.js`.
- `render()`가 innerHTML로 그리고, 클릭은 `data-a`, 폼은 `data-form`, 변경은 `data-ch`로 받아요. 화면 상태는 `S`, 자료는 `D`.
- 선생님 통합 화면 코드: `app.js`의 "메이트 통합 화면" 부분 (`tabsNow`, `teacherShell`, `peopleView`, `mateAction`, `mateForm`). CSS는 `style.css` 아래쪽 "메이트 디자인"부터.
- 사이트 제목: MATE + 노란 점(Haley가 고른 시안 1번). `app.js`의 `LOGO`(SVG) 하나를 로그인·선생님·학생 화면이 같이 써요. 브라우저 탭 그림은 `index.html`의 `rel="icon"`.
- 글꼴: Pretendard(본문), Fredoka(영어 단어에만. 탭·제목 띠와 칸 안 숫자·"Day 6"은 Pretendard: Haley가 반듯한 글꼴을 원함, `fonts/Fredoka-Variable.woff2`), 나눔고딕(단어 목록, 암기 카드의 한글 뜻은 얇은 400), 나눔스퀘어라운드 ExtraBold("뜻 → 단어"에서 문제로 크게 나오는 한글. Fredoka에는 한글이 없어서 가장 닮은 글꼴), 종이 시험지도 Pretendard(로고 "Mate."만 ExtraBold `MateLogo`). 모두 `fonts/`에 직접 넣어 둠.
- Firebase(WORDS·관리): 프로젝트 **mate-words-web**. `config.js`에 실제 설정(공개해도 되는 값). **데모용 config로 덮어쓰지 말 것.**
- 선생님 Google 계정: `haleycharm464@gmail.com` (config.js `TEACHER_GOOGLE_EMAILS`, firestore.rules `isGoogleTeacher`).
- `firestore.rules`는 Haley가 Firebase 콘솔에 직접 붙여 넣어야 적용돼요. 규칙을 바꾸면 붙여 넣을 내용을 따로 알려 주기.
- 세트 추가용 가져오기: `imports/index.json` + 팩 파일을 올리면 선생님 화면에 노란 "가져오기" 띠가 떠요.

## 배포 순서
1. 고친 뒤 데모로 먼저 확인: `sh tools/make-demo.sh /tmp/mate-demo` → 그 폴더 파일을 데모 아티팩트에 올리기(patch).
2. Haley가 괜찮다고 하면: `sh tools/stamp.sh` (캐시 방지 버전 붙이기) → commit → push.
3. Haley에게 "Ctrl+Shift+R로 한 번 새로고침" 안내.

## Haley 선호
- 글꼴 시안을 만들 때 **고운돋움과 주아는 넣지 않아요**(어떤 시안이든, Haley 2026-12-29).
- 화면을 바꾸면 데모에 바로 반영하고, 따로 시안 그림(PNG)은 보내지 않아도 돼요(요청할 때만).
- 실제 사이트에 올리는 것은 Haley가 "올려줘"라고 할 때.
- 디자인: 흰 바탕, 회색 배경 최소로. 메뉴 색은 고른 탭·제목 띠·고른 목록에만 연하게(Today 보라 #f0eafc, Test 파랑 #e9effd, Words 초록 #eef7df, Mbest 주황에 가까운 노랑 #ffecc2, 관리 연노랑 #fff8cf). 기록한 칸·막대·달력 일정은 탭 색에 맞춰요(`--mark`: Test #cddafb, Words #dcf0bd, Mbest 살구 #ffcb94, 관리 노랑 #fbeea6, Today 보라 #ddd1f8. Today 표에서는 칸 종류를 따라감), 검은 버튼은 그 화면의 주된 일 하나에만.
- 고른 버튼은 탭 색으로 칠하고 진한 탭 색 테두리(`--edge`)를 둘러요. Words는 노랑 대신 초록(`--sel`). Words 결과는 초록만 쓰지 않아요: 외운 정도 초록, 시험 점수 #acd29a(`--deep`, Haley가 고른 색. 하늘색은 싫어함, `.ltest`·`.score-chip`), 틀린 단어 노랑(`.wrw`). 표에서 고른 학생은 이름 둘레 네모 칸. 과목 색은 `demo.js`의 `SJ`(수학 파랑, 영어 보라, 국어 분홍, 과학 초록, 사회 살구, 역사 노랑). **결석은 빨간색**(`.absb`)으로 또렷하게.
- 학생 이름·교재·진도 글자는 15px, 굵기 600까지만(크고 굵게 하지 않기).
- 네 모서리는 모두 똑같이 둥글게(모서리마다 다르게 하지 않기). 버튼은 낮고 좁게(여백을 많이 두지 않기), 화면 한쪽이 비지 않게 채워요.
- **움직임 최소화**: 누르거나 고를 때 탭·버튼·옆 내용의 크기와 자리가 바뀌지 않게 해요. 고른 표시는 색·테두리로만, 굵기를 바꿀 때는 폭을 미리 잡아 둬요(`.tw`). 새 기능도 똑같이.
- **가로 스크롤 없이**: 표는 `.t.fit`(폭에 맞춰 줄고, 휴대폰에서는 `data-l` 이름표와 함께 위아래로 쌓임)으로 만들어요. 관리·Words 표는 휴대폰에서 아직 가로 스크롤이 남아 있어요.
- 학생 화면 글자 굵기: 제목·단어 600, 버튼·이름 500까지만, 세트 이름(UNIT 01)은 700, "내 단어장"은 600. Pretendard 700은 Bold 하나만 연결해요(ExtraBold·Black을 700으로 또 적으면 글자가 다 굵어져요).
- 공부 화면 맨 위는 모두 똑같아요(뒤로가기 화살표, 세트 이름, 진도, 얇은 막대 `.sbar`). 테스트는 연한 파랑 바탕에 흰 카드(`.blu`, Haley가 고른 시안 1번), 암기는 노랑.
- 암기 카드의 뜻은 쉼표마다 줄을 나눠요(괄호 안 쉼표와 문장 해석은 그대로).
- 학생 시험 목록 글자는 단어 화면과 같게(시험 이름 20px 700, 설명 15px, 버튼 16px 500).
- 학생 화면 색: 연두색이 많으면 안 돼요(Haley). 세트 칸은 흰 바탕에 테두리, 외운 만큼은 얇은 막대(`--deep`)만. 고른 메뉴는 아주 연하게(단어 #eef7df, 시험 #e9effd). 복습 칸 연노랑 #fdf3c6, 카드 바탕 #fdeeb0, 시험 파랑 #cddafb.

## 다음 할 일 (제안)
1. 학생 명단 하나로 합치기: 가져오기 버튼은 만들었어요. 남은 일은 관리에서 학생을 넣거나 고치면 TEST·MBEST 명단에도 바로 나오게 잇기(`links` 사용).
2. 데모의 오늘·단어시험·엠베스트 화면을 실제 기록(mate-test-records)과 잇기. 지금 실제 사이트의 두 탭은 예전 진도표를 그대로 열어요.
3. (했어요) 학생 휴대폰 화면 새 디자인.
4. WORDS: 휴대폰에서 교재 고르기 드롭다운.
5. 사이트를 `ilovematestudy-lab/mate`로 옮기기 → 두 Firebase 모두 승인된 도메인에 `ilovematestudy-lab.github.io` 추가 필요.
