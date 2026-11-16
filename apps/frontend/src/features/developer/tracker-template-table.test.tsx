// 트래커 템플릿 테이블이 고친 행만 저장 가능하고, 저장 시 4개 필드를 모두 보내는지 검증한다
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TrackerTemplateTable from '@/features/developer/tracker-template-table';
import { api } from '@/shared/api/api';

const singular = {
	idx: '5',
	name: 'singular',
	trackerTrackingUrlTemplate: 'https://singularassist.sng.link/{pid}/{app_id}?sub2={view_code}',
	mecrossPostbackInstallUrlTemplate: 'http://api/singular/install',
	mecrossPostbackEventUrlTemplate: 'http://api/singular/event',
};

const renderTable = () =>
	render(
		<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
			<TrackerTemplateTable data={[singular]} />
		</QueryClientProvider>,
	);

const saveButton = () => screen.getByRole('button', { name: '저장' });

// Input.TextArea의 autoSize가 ResizeObserver를 요구하지만 jsdom에는 없다
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

describe('TrackerTemplateTable', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(api, 'updateTracker').mockResolvedValue(singular);
	});

	it('고치기 전에는 저장 버튼이 비활성이다', () => {
		renderTable();
		expect(saveButton().hasAttribute('disabled')).toBe(true);
	});

	it('트래킹 URL을 고쳐 저장하면 나머지 필드까지 함께 보낸다', async () => {
		renderTable();
		const changed = `${singular.trackerTrackingUrlTemplate}&pshid={view_code}`;

		fireEvent.change(screen.getByLabelText('singular TRACKING URL'), { target: { value: changed } });
		fireEvent.click(saveButton());

		// mutate는 두 번째 인자로 react-query 컨텍스트를 넘기므로 첫 인자만 확인한다
		await waitFor(() =>
			expect(vi.mocked(api.updateTracker).mock.calls[0]?.[0]).toEqual({ ...singular, trackerTrackingUrlTemplate: changed }),
		);
	});
});
