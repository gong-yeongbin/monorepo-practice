import React from 'react';
import { axiosInstance } from '@/shared/api/axios';
import { TrackingMode } from '@/shared/lib/tracking-mode';

export const getDataWithCvr = (data: any) => {
	data.forEach((row: { cvr: number; install: string; click: string }) => {
		const cvrValue = (parseInt(row.install, 10) / parseInt(row.click, 10)) * 100;
		const roundedCvr = roundCvr(cvrValue);
		row.cvr = ensureFiniteNumber(roundedCvr);
	});
	return [...data];
};

const ensureFiniteNumber = (cvr: any) => {
	if (Number.isNaN(cvr) || !Number.isFinite(cvr)) {
		return 0;
	}
	return cvr;
};

const roundCvr = (data: number) => {
	const scaled = Number((Math.abs(data) * 100).toPrecision(15));
	return (Math.round(scaled) / 100) * Math.sign(data);
};

// --- backend 응답(snake_case·숫자 타입) → 레거시 화면 형태(camelCase·문자열) 매퍼 ---
// 테이블·합계 유틸(getTotal의 includes(','), getCell.normal의 replace 등)이 문자열 카운터를
// 가정하므로 숫자 카운터는 전부 문자열로 변환한다.

interface BackendCounters {
	click: number;
	install: number;
	registration: number;
	retention: number;
	purchase: number;
	revenue: number;
	etc1: number;
	etc2: number;
	etc3: number;
	etc4: number;
	etc5: number;
}

export const toCounterStrings = (row: BackendCounters) => ({
	click: String(row.click),
	install: String(row.install),
	registration: String(row.registration),
	retention: String(row.retention),
	purchase: String(row.purchase),
	revenue: String(row.revenue),
	etc1: String(row.etc1),
	etc2: String(row.etc2),
	etc3: String(row.etc3),
	etc4: String(row.etc4),
	etc5: String(row.etc5),
});

// backend에는 platform 필드가 없어 광고명 접미사 (AOS)/(iOS)에서 파생한다
export const platformFromName = (name: string) => {
	if (name.includes('(iOS)')) {
		return 'iOS';
	}
	if (name.includes('(AOS)')) {
		return 'AOS';
	}
	return '';
};

export const mapDashboardRow = (row: BackendCounters & { advertising_id: number; advertising_name: string }) => ({
	idx: String(row.advertising_id),
	name: row.advertising_name,
	platform: platformFromName(row.advertising_name),
	...toCounterStrings(row),
});

export const mapDetailRow = (
	row: BackendCounters & {
		campaign_id: number;
		campaign_name: string;
		type: string;
		is_active: boolean;
		media_id: number;
		media_name: string;
		token: string;
		unregistered: number;
	},
) => ({
	campaignIdx: String(row.campaign_id),
	campaignName: row.campaign_name,
	type: row.type,
	status: row.is_active ? 1 : 0,
	createdAt: '', // backend detail 응답에 생성일이 없다
	mediaIdx: String(row.media_id),
	mediaName: row.media_name,
	token: row.token,
	unregistered: String(row.unregistered),
	...toCounterStrings(row),
});

export const mapDailyRow = (row: BackendCounters & { created_date: string; unregistered: number }) => ({
	createdAt: row.created_date,
	unregistered: String(row.unregistered),
	...toCounterStrings(row),
});

export const mapDailyDetailRow = (
	row: BackendCounters & { view_code: string; pub_id: string | null; sub_id: string | null },
) => ({
	viewCode: row.view_code,
	pubId: row.pub_id ?? '',
	subId: row.sub_id ?? '',
	...toCounterStrings(row),
});

// backend 포스트백 로그(snake_case) 응답 행
interface BackendPostbackLog {
	tracker_name: string;
	event_name: string;
	click_id: string;
	pub_id: string | null;
	sub_id: string | null;
	view_code: string;
	token: string;
	adid: string | null;
	idfa: string | null;
	ip: string;
	country_code: string | null;
	device_model: string | null;
	device_manufacturer: string | null;
	device_type: string | null;
	os: string | null;
	os_version: string | null;
	carrier: string | null;
	language: string | null;
	app_version: string | null;
	clicked_at: string | null;
	installed_at: string | null;
	evented_at: string | null;
	media_sent_at: string | null;
	revenue_currency: string | null;
	revenue: string | null;
}

// sendUrl은 backend postback 테이블에 없는 데이터 갭이라 빈 값으로 채운다
export const mapInstallLogRow = (row: BackendPostbackLog) => ({
	carrier: row.carrier ?? '',
	deviceModel: row.device_model ?? '',
	deviceManufacturer: row.device_manufacturer ?? '',
	deviceType: row.device_type ?? '',
	os: row.os ?? '',
	country: row.country_code ?? '',
	language: row.language ?? '',
	appVersion: row.app_version ?? '',
	ip: row.ip,
	adid: row.adid ?? row.idfa ?? '',
	clickId: row.click_id,
	viewCode: row.view_code,
	pubId: row.pub_id ?? '',
	subId: row.sub_id ?? '',
	clickTime: row.clicked_at ?? '',
	installTime: row.installed_at ?? '',
	sendTime: row.media_sent_at ?? '',
	sendUrl: '',
});

export const mapEventLogRow = (row: BackendPostbackLog) => ({
	...mapInstallLogRow(row),
	eventName: row.event_name,
	eventTime: row.evented_at ?? '',
	revenue: Number(row.revenue) || 0,
	currency: row.revenue_currency ?? '',
});

export const mapUnregisteredLogRow = (row: { event_name: string; count: number }) => ({
	eventName: row.event_name,
	count: String(row.count),
});

export const mapAdvertisingListItem = (row: {
	id: number;
	name: string;
	image: string | null;
	status: boolean;
	campaign: number;
}) => ({
	idx: String(row.id),
	name: row.name,
	platform: platformFromName(row.name),
	imageUrl: row.image,
	status: row.status ? 1 : 0,
	campaign: row.campaign,
	createdAt: '',
	updatedAt: '',
});

// 목록 페이지 응답: 현재 페이지 항목 + 검색 조건 전체 건수(페이지네이션용)
export const mapAdvertisingListPage = (page: { items: Parameters<typeof mapAdvertisingListItem>[0][]; total: number }) => ({
	items: page.items.map(mapAdvertisingListItem),
	total: page.total,
});

export const mapCampaignListItem = (row: {
	campaign_id: number;
	token: string;
	campaign_name: string;
	type: string;
	is_active: boolean;
	media_name: string;
	tracker_tracking_url: string;
}) => ({
	campaignIdx: String(row.campaign_id),
	token: row.token,
	campaignName: row.campaign_name,
	campaignType: row.type,
	campaignStatus: row.is_active ? 1 : 0,
	mediaName: row.media_name,
	trackerName: '',
	trackerTrackingUrl: row.tracker_tracking_url,
});

// GET /reservations 행을 예약 목록 테이블(ReservedColumns)로 매핑한다
export const mapReservationRow = (row: {
	id: number;
	campaign_id: number;
	name: string;
	tracking_url: string;
	reserved_at: string;
	is_applied: boolean;
	campaign_name: string;
	media_name: string;
}) => ({
	reservationIdx: String(row.id),
	campaignIdx: String(row.campaign_id),
	reservedAt: row.reserved_at,
	campaignName: row.campaign_name,
	mediaName: row.media_name,
	newTrackerTrackingUrl: row.tracking_url,
	status: row.is_applied,
});

export const mapConfigRow = (row: {
	tracker_event_name: string;
	admin_event_name: string;
	media_event_name: string;
	send_media: boolean;
}) => ({
	tracker: row.tracker_event_name,
	admin: row.admin_event_name,
	media: row.media_event_name,
	status: row.send_media ? 1 : 0,
});

// 이벤트 편집 화면의 행을 PATCH /config/:campaignId 배열 body로 역변환한다.
// backend가 세 이름 모두 IsNotEmpty로 검증하므로 빈 행은 제외한다.
export const mapEventsToConfigPayload = (events: Array<{ tracker: string; admin: string; media: string; status: number }>) =>
	events
		.filter(event => event.tracker !== '' && event.admin !== '' && event.media !== '')
		.map(event => ({
			tracker_event_name: event.tracker,
			admin_event_name: event.admin,
			media_event_name: event.media,
			send_media: event.status === 1,
		}));

export const mapMediaRow = (row: {
	id: number;
	name: string;
	install_postback_url: string;
	event_postback_url: string;
	campaign?: number;
}) => ({
	idx: String(row.id),
	name: row.name,
	mediaPostbackInstallUrlTemplate: row.install_postback_url,
	mediaPostbackEventUrlTemplate: row.event_postback_url,
	campaign: row.campaign,
});

export const mapTrackerRow = (row: {
	id: number;
	name: string;
	tracking_url: string;
	install_postback_url: string;
	event_postback_url: string;
}) => ({
	idx: String(row.id),
	name: row.name,
	trackerTrackingUrlTemplate: row.tracking_url,
	mecrossPostbackInstallUrlTemplate: row.install_postback_url,
	mecrossPostbackEventUrlTemplate: row.event_postback_url,
});

export const mapAdvertiserRow = (row: { id: number; name: string }) => ({
	idx: String(row.id),
	name: row.name,
});

// 로그인 기록(보안 감사). browser·os·device_type은 백엔드가 조회 시점에 user_agent를 해석한 값이다
export const mapLoginHistoryRow = (row: {
	id: number;
	user_id: number | null;
	email: string;
	result: string;
	ip: string;
	user_agent: string | null;
	created_at: string;
	browser: string | null;
	os: string | null;
	device_type: string;
}) => ({
	idx: String(row.id),
	email: row.email,
	result: row.result,
	ip: row.ip,
	browser: row.browser,
	os: row.os,
	deviceType: row.device_type,
	createdAt: row.created_at,
});

export const mapLoginHistoryPage = (page: { items: Parameters<typeof mapLoginHistoryRow>[0][]; total: number }) => ({
	items: page.items.map(mapLoginHistoryRow),
	total: page.total,
});

export const mapUserRow = (row: {
	id: number;
	email: string;
	role: string;
	approved: boolean;
	created_at: string;
	advertising_ids: number[];
}) => ({
	idx: String(row.id),
	email: row.email,
	role: row.role,
	approved: row.approved,
	createdAt: row.created_at,
	// antd Select의 값은 문자열이라(SelectOptions의 idx 규약) 문자열로 맞춘다
	advertisingIds: row.advertising_ids.map(String),
});

export const mapAdvertisingInfo = (row: {
	advertiser: string;
	tracker: string;
	advertising: string;
	image: string | null;
	media: string[];
}) => ({
	advertiser: row.advertiser,
	tracker: row.tracker,
	advertising: row.advertising,
	advertisingImageUrl: row.image ?? '',
	media: row.media,
});

export const mapCampaignInfo = (row: {
	id: number;
	token: string;
	name: string;
	type: string;
	is_active: boolean;
	tracker_tracking_url: string;
}) => ({
	idx: String(row.id),
	token: row.token,
	name: row.name,
	type: row.type,
	status: row.is_active ? 1 : 0,
	trackerTrackingUrl: row.tracker_tracking_url,
	// 저장된 값이 아니라 캠페인 token으로 조립하는 매체 배포용 트래킹 URL ({click_id} 등은 매체가 치환하는 플레이스홀더)
	mecrossTrackingUrl: `http://api.mecrosspro.com/tracking?token=${row.token}&click_id={click_id}&pub_id={pub_id}&sub_id={sub_id}&idfa={idfa}&adid={adid}`,
	appkey: '',
	trackerTrackingStatus: 0,
	mecrossTrackingStatus: 0,
	createdAt: '',
	updatedAt: '',
});

/* v8 ignore start -- axios 조회 함수는 순수 로직 테스트 범위 밖이라 커버리지에서 제외 */
const getDashboardData = async (date: string) => {
	const res = await axiosInstance.get(`/dashboard?date=${date}`);
	return res.data.data.map(mapDashboardRow);
};

const getDetail = async (info: { date: (string | null)[]; paramId: string | undefined }) => {
	const { date, paramId } = info;
	const res = await axiosInstance.get(
		`/dashboard/detail/${paramId}?start_date=${date[0]}&end_date=${date[1]}`,
	);
	const dataWithCvr = getDataWithCvr(res.data.data.map(mapDetailRow));
	return dataWithCvr;
};

const getMedia = async () => {
	const res = await axiosInstance.get(`/media`);
	return res.data.data.map(mapMediaRow);
};

const createMedia = async (body: { name: string; install_postback_url: string; event_postback_url: string }) => {
	await axiosInstance.post('/media', body);
};

const getTrackers = async () => {
	const res = await axiosInstance.get(`/trackers`);
	return res.data.data.map(mapTrackerRow);
};

// 트래커 템플릿 수정. backend가 전체 교체라 4개 필드를 모두 보낸다.
const updateTracker = async (info: {
	idx: string;
	name: string;
	trackerTrackingUrlTemplate: string;
	mecrossPostbackInstallUrlTemplate: string;
	mecrossPostbackEventUrlTemplate: string;
}) => {
	const { idx, name, trackerTrackingUrlTemplate, mecrossPostbackInstallUrlTemplate, mecrossPostbackEventUrlTemplate } = info;
	const res = await axiosInstance.patch(`/trackers/${idx}`, {
		name,
		tracking_url: trackerTrackingUrlTemplate,
		install_postback_url: mecrossPostbackInstallUrlTemplate,
		event_postback_url: mecrossPostbackEventUrlTemplate,
	});
	return mapTrackerRow(res.data.data);
};

const getAdvertisers = async () => {
	const res = await axiosInstance.get(`/advertisers`);
	return res.data.data.map(mapAdvertiserRow);
};

const getDaily = async (date: (string | null)[]) => {
	const token = sessionStorage.getItem('detailToken');
	// token은 값이 있을 때만 붙인다 — backend가 빈 token을 400으로 거부한다
	const res = await axiosInstance.get(
		`/dashboard/daily?start_date=${date[0]}&end_date=${date[1]}${token ? `&token=${token}` : ''}`,
	);
	const dataWithCvr = getDataWithCvr(res.data.data.map(mapDailyRow));
	return dataWithCvr;
};

const getDailyDetail = async (info: {
	date: (string | null)[];
	orderType: string;
	order: string;
}) => {
	const { date, orderType, order } = info;
	const token = sessionStorage.getItem('detailToken');
	const res = await axiosInstance.get(
		`/dashboard/dailydetail?start_date=${date[0]}&end_date=${date[1]}&type=${orderType}&order=${order}&token=${token}`,
	);
	const dataWithCvr = getDataWithCvr(res.data.data.map(mapDailyDetailRow));
	return dataWithCvr;
};

const getPostbackInstalls = async (info: {
	startDate: string | null;
	endDate: string | null;
	token?: string | null;
	viewCode?: string | null;
}) => {
	const { startDate, endDate, token, viewCode } = info;
	// view_code는 base64 원문이라 `+`·`/`·`=`가 섞여 있어 그대로 넣으면 서버 파싱으로 값이 달라진다 — 인코딩해서 전송
	const res = await axiosInstance.get(
		`/postbacks/install?start_date=${startDate}&end_date=${endDate}${token ? `&token=${token}` : ''}${
			viewCode ? `&view_code=${encodeURIComponent(viewCode)}` : ''
		}`,
	);
	return res.data.data.map(mapInstallLogRow);
};

const getPostbackEvents = async (info: {
	startDate: string | null;
	endDate: string | null;
	token: string | null;
	eventName: string;
	viewCode?: string | null;
}) => {
	const { startDate, endDate, token, eventName, viewCode } = info;
	// view_code는 base64 원문이라 `+`·`/`·`=`가 섞여 있어 그대로 넣으면 서버 파싱으로 값이 달라진다 — 인코딩해서 전송
	const res = await axiosInstance.get(
		`/postbacks/event?start_date=${startDate}&end_date=${endDate}&token=${token}&event_name=${eventName}${
			viewCode ? `&view_code=${encodeURIComponent(viewCode)}` : ''
		}`,
	);
	return res.data.data.map(mapEventLogRow);
};

const getPostbackUnregistered = async (info: {
	startDate: string | null;
	endDate: string | null;
	token: string | null;
}) => {
	const { startDate, endDate, token } = info;
	const res = await axiosInstance.get(
		`/postbacks/unregistered?start_date=${startDate}&end_date=${endDate}&token=${token}`,
	);
	return res.data.data.map(mapUnregisteredLogRow);
};

// 광고 상세 화면의 엑셀 다운로드용 — 그 광고의 모든 캠페인 포스트백을 한 번에 받는다.
// 여러 캠페인이 섞이므로 캠페인·매체 이름을 조인할 수 있도록 token을 남긴다.
const getPostbackExport = async (info: { paramId: string | undefined; date: (string | null)[] }) => {
	const { paramId, date } = info;
	const res = await axiosInstance.get(
		`/postbacks?advertising_id=${paramId}&start_date=${date[0]}&end_date=${date[1]}`,
	);
	const { installs, events, unregistered } = res.data.data;
	return {
		installs: installs.map((row: BackendPostbackLog) => ({
			...mapInstallLogRow(row),
			token: row.token,
		})),
		events: events.map((row: BackendPostbackLog) => ({
			...mapEventLogRow(row),
			token: row.token,
		})),
		unregistered: unregistered.map(
			(row: { token: string; event_name: string; count: number }) => ({
				...mapUnregisteredLogRow(row),
				token: row.token,
			}),
		),
	};
};

const getReservations = async (paramId?: string) => {
	const res = await axiosInstance.get(`/reservations?advertisingId=${paramId}`);
	return res.data.data.map(mapReservationRow);
};

// 서버 페이징. page는 1부터, 응답은 { items, total }
const getAdvertising = async (obj: {
	searchWords?: string;
	page: number;
	pageSize: number;
}) => {
	const { searchWords, page, pageSize } = obj;
	const res = await axiosInstance.get(`/advertising?search=${searchWords}&offset=${(page - 1) * pageSize}&limit=${pageSize}`);
	return mapAdvertisingListPage(res.data.data);
};

// 승인 대기 목록은 approved=false로 조회한다(생략하면 전체)
const getUsers = async (approved?: boolean) => {
	const res = await axiosInstance.get(`/users${approved === undefined ? '' : `?approved=${approved}`}`);
	return res.data.data.map(mapUserRow);
};

// 승인·역할·허용 광고를 한 번에 보낸다. advertising_ids는 통째 교체라 화면의 현재 선택 전부를 담아야 한다.
const updateUser = async (info: { idx: string; approved?: boolean; role?: string; advertisingIds?: string[] }) => {
	const { idx, approved, role, advertisingIds } = info;
	const res = await axiosInstance.patch(`/users/${idx}`, {
		...(approved !== undefined && { approved }),
		...(role !== undefined && { role }),
		...(advertisingIds !== undefined && { advertising_ids: advertisingIds.map(Number) }),
	});
	return mapUserRow(res.data.data);
};

const deleteUser = async (idx: string) => {
	await axiosInstance.delete(`/users/${idx}`);
};

// 로그인 기록 — 서버 페이징(최신순). advertising 목록과 같은 offset/limit 규약
const getLoginHistories = async (obj: { page: number; pageSize: number }) => {
	const { page, pageSize } = obj;
	const res = await axiosInstance.get(`/login-histories?offset=${(page - 1) * pageSize}&limit=${pageSize}`);
	return mapLoginHistoryPage(res.data.data);
};

const getCampaigns = async (paramId?: string) => {
	const res = await axiosInstance.get(`/campaigns?advertisingId=${paramId}`);
	return res.data.data.map(mapCampaignListItem);
};

const getCampaignEvents = async (campaignIdx?: string) => {
	const res = await axiosInstance.get(`/config/${campaignIdx}`);
	return res.data.data.map(mapConfigRow);
};

const getTrackingMode = async (): Promise<TrackingMode> => {
	const res = await axiosInstance.get('/tracking-mode');
	return res.data.data.mode;
};

const updateTrackingMode = async (mode: TrackingMode) => {
	await axiosInstance.patch('/tracking-mode', { mode });
};

export const api = {
	getDashboardData,
	getDetail,
	getMedia,
	createMedia,
	getTrackers,
	updateTracker,
	getAdvertisers,
	getDaily,
	getDailyDetail,
	getPostbackInstalls,
	getPostbackEvents,
	getPostbackUnregistered,
	getPostbackExport,
	getReservations,
	getAdvertising,
	getUsers,
	getLoginHistories,
	updateUser,
	deleteUser,
	getCampaigns,
	getCampaignEvents,
	getTrackingMode,
	updateTrackingMode,
};
/* v8 ignore stop */
