# features

기능별 화면 계층. 각 폴더가 하나의 기능(라우트)에 대응한다. `home`/`login`/`signup`/`advertising`/`detail`/`media`/`tracker`/`developer`.

## 기능 폴더 구성 패턴

한 기능은 보통 이렇게 이뤄진다.
- `<기능>.tsx` — 화면 컴포넌트. 라우트 진입점. `api`를 `useQuery`로 감싸 데이터를 가져오고, 하위 테이블·폼에 넘긴다.
- `<name>-table.tsx` — `@tanstack/react-table` 기반 목록 테이블. 테이블별 컬럼 타입(`AdvertiserColumns` 등)을 이 파일에 정의한다(파일마다 shape이 다르므로 통합하지 않음).
- `<name>-form.tsx` / `*-form.tsx` — 생성·수정 폼.
- `<name>.styles.tsx` / `<기능>.styles.tsx` — styled-components 스타일.

중첩 라우트는 하위 폴더로 표현한다 — `advertising/campaigns/events`, `detail/change`, `detail/daily/daily-detail`.

## 특이 구조

- `home/home.tsx`는 일반 화면이 아니라 **레이아웃 셸**이다. 네비게이션·프로필·브레드크럼을 렌더하고 `<Outlet />`으로 자식 라우트(dashboard·detail·advertising 등)를 그린다.
- `detail`은 세 갈래로 나뉜다 — `detail`(기본 상세), `change`(예약 변경), `daily`(일별 통계, 다시 `daily-detail`로).
- **역할 가드는 라우트에 건다.** `app.tsx`에서 `PrivateRoute`(`shared/ui/private-route.tsx`)가 두 갈래로 쓰인다 — `allow={['DEVELOPER', 'ADMIN']}` 그룹이 운영 화면(`:id/change`·`advertising`·`media`·`tracker`)을 감싸고, `developer`만 `allow={['DEVELOPER']}`다. 판정은 access token payload에서 직접 읽고, 역할이 아니면 `/`로 되돌린다. USER는 대시보드·상세·일별만 남는다.
- `developer`는 탭 여섯 개다 — `전체 사용자` / `승인 대기 (n)` / `로그인 기록` / `매체 추가` / `트래킹 제어` / `트래커 템플릿`(이 순서, 기본 탭은 전체 사용자). 가입 승인과 사용자별 허용 광고 목록을 관리하며 — 허용 광고(`advertising_ids`)는 backend에서 **통째 교체**라 다중 선택을 즉시 보내지 않고 행별 편집 상태로 모았다가 버튼을 눌러야 PATCH한다(`user-table.tsx`).
- `developer`의 `트래킹 제어` 탭(`tracking-mode-panel.tsx`)은 트래킹 클릭 수용 모드를 바꾼다 — `정상`/`절반`/`전면`. 실서비스 클릭이 멈추는 스위치라 라디오 선택을 즉시 보내지 않고 [적용]을 눌러야 하며, 차단 방향(`half`·`closed`)은 확인 모달을 한 번 더 받는다(`shared/lib/tracking-mode.ts`의 `confirm`). backend가 DEVELOPER 전용이라 이 탭을 ADMIN이 보는 화면으로 옮기면 403이 난다.
- `developer`의 `매체 추가` 탭(`media-form.tsx`)은 매체가 준 포스트백 URL 원문을 붙여 넣으면 `{플레이스홀더}`를 뽑아 자리마다 backend가 치환하는 키(`shared/lib/media-postback-template.ts`의 `MEDIA_POSTBACK_KEYS`) 중 하나를 고르게 하고, 치환된 템플릿을 미리보기한 뒤 `POST /media`로 저장한다. 쿼리 키 이름은 건드리지 않고 중괄호 안만 바꾼다. 안 고른 자리는 그대로 두면 backend가 빈값으로 보낸다. 이름 중복(409)은 안내만 띄운다.
- `developer`의 `로그인 기록` 탭(`login-history-table.tsx`)은 `GET /login-histories`를 **서버 페이징**(25건, `offset`/`limit` + `total`, antd `Pagination` + `keepPreviousData` — `advertising-table.tsx`와 같은 패턴)으로 보여준다. `useQuery`를 탭 컴포넌트 안에 둬서 **탭을 처음 열 때만 조회**된다(antd Tabs는 비활성 탭을 열기 전까지 렌더하지 않는다). 결과는 Tag로(성공/비밀번호 불일치/미승인 계정), 브라우저·OS는 backend가 해석해 준 값을 쓰고 해석 실패(curl 등)는 `-`로 표시한다. 사용자별 필터는 아직 없다(API에는 `user_id` 파라미터가 있다).
- `developer`의 `트래커 템플릿` 탭(`tracker-template-table.tsx`)은 트래커별 트래킹·포스트백 URL 템플릿을 고친다. `PATCH /trackers/:id`가 전체 교체라 행 단위로 편집을 모아 [저장]을 눌러야 4개 필드를 함께 보낸다. 상단 메뉴의 `트래커 관리`(`features/tracker`)는 ADMIN도 보는 읽기 전용 보기·복사 화면으로 그대로 둔다. 템플릿은 캠페인 생성 시 복사되는 견본이라 이미 만들어진 `campaign.tracker_tracking_url`에는 반영되지 않는다.

## 규칙

- 데이터 조회는 컴포넌트에서 직접 axios를 부르지 말고 `shared/api`의 `api` 객체 함수를 `useQuery`로 감싼다.
- 여러 기능이 공유하는 UI(모달·인포카드 등)는 `features`가 아니라 `shared/ui`에 둔다.
- 파일·폴더는 kebab-case, 컴포넌트 export는 PascalCase(루트 `apps/frontend/CLAUDE.md` 네이밍 규칙).
