// 트래커 템플릿(트래킹·포스트백 URL) 편집 테이블 — 행별로 고쳐 두고 [저장]을 눌러야 PATCH한다
import React, { useMemo, useState } from 'react';
import { Button, Input, message } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useReactTable, getCoreRowModel, flexRender, createColumnHelper } from '@tanstack/react-table';
import { TableStyles } from '@/app/global-styles';
import { api } from '@/shared/api/api';

export interface TrackerTemplateColumns {
	idx: string;
	name: string;
	trackerTrackingUrlTemplate: string;
	mecrossPostbackInstallUrlTemplate: string;
	mecrossPostbackEventUrlTemplate: string;
}

type UrlField = 'trackerTrackingUrlTemplate' | 'mecrossPostbackInstallUrlTemplate' | 'mecrossPostbackEventUrlTemplate';

const columnHelper = createColumnHelper<TrackerTemplateColumns>();

const TrackerTemplateTable = (props: { data: TrackerTemplateColumns[] }) => {
	const { data } = props;
	const queryClient = useQueryClient();

	// 입력마다 보내지 않고 행별 편집 상태로 모아 뒀다가 [저장]을 눌러야 PATCH한다
	const [edits, setEdits] = useState<Record<string, Partial<Pick<TrackerTemplateColumns, UrlField>>>>({});

	const editOf = (row: TrackerTemplateColumns): TrackerTemplateColumns => ({ ...row, ...edits[row.idx] });

	const patchEdit = (row: TrackerTemplateColumns, field: UrlField, value: string) => {
		setEdits(prev => ({ ...prev, [row.idx]: { ...prev[row.idx], [field]: value } }));
	};

	const mutation = useMutation({
		mutationFn: api.updateTracker,
		onSuccess: (_, variables) => {
			message.success('저장했습니다.');
			setEdits(prev => {
				const next = { ...prev };
				delete next[variables.idx];
				return next;
			});
			queryClient.invalidateQueries({ queryKey: ['trackers'] });
		},
	});

	const urlColumn = (field: UrlField, header: string) =>
		columnHelper.accessor(field, {
			header,
			cell: info => (
				<Input.TextArea
					aria-label={`${info.row.original.name} ${header}`}
					autoSize={{ minRows: 1, maxRows: 4 }}
					value={editOf(info.row.original)[field]}
					onChange={event => patchEdit(info.row.original, field, event.target.value)}
				/>
			),
		});

	const columns = useMemo(
		() => [
			columnHelper.accessor('name', { header: 'TRACKER' }),
			urlColumn('trackerTrackingUrlTemplate', 'TRACKING URL'),
			urlColumn('mecrossPostbackInstallUrlTemplate', 'INSTALL URL'),
			urlColumn('mecrossPostbackEventUrlTemplate', 'EVENT URL'),
			columnHelper.display({
				id: 'actions',
				header: '',
				cell: info => {
					const row = info.row.original;
					return (
						<Button size="small" type="primary" disabled={!edits[row.idx]} loading={mutation.isPending} onClick={() => mutation.mutate(editOf(row))}>
							저장
						</Button>
					);
				},
			}),
		],
		[edits, mutation.isPending],
	);

	const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

	return (
		<TableStyles height="calc(var(--vh, 1vh) * 100 - 16.3rem)">
			<table id="tracker-template-table" className="sticky">
				<thead>
					{table.getHeaderGroups().map(headerGroup => (
						<tr key={headerGroup.id} className="tr">
							{headerGroup.headers.map(header => (
								<th key={header.id} className="th">
									{flexRender(header.column.columnDef.header, header.getContext())}
								</th>
							))}
						</tr>
					))}
				</thead>

				<tbody>
					{table.getRowModel().rows.map(row => (
						<tr key={row.id} className="tr">
							{row.getVisibleCells().map(cell => (
								<td key={cell.id} className="td">
									{flexRender(cell.column.columnDef.cell, cell.getContext())}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</TableStyles>
	);
};

export default TrackerTemplateTable;
