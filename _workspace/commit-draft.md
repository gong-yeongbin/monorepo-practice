feat(stream): 스트림 컨슈머 기동 시 죽은 컨슈머를 그룹에서 정리

태스크가 뜰 때마다 컨슈머 이름이 새로 생기고 그룹에서 지워지지 않아, 기동 시 idle이 1시간 이상이고 pending이 없는 컨슈머를 DELCONSUMER로 삭제합니다.
pending이 남은 컨슈머와 자기 자신은 지우지 않으며, 정리에 실패해도 소비는 정상적으로 시작됩니다.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
