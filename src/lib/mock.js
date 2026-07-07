// Baked-in mock data. Served when VITE_USE_MOCK=true so the UI runs with zero
// backend. Deliberately messy: blank owners, duplicates the IRE merged, and a
// couple of INSERT_AS_INCOMPLETE records that need human review.

export const mockCis = [
  { sys_id: 'a1f0c001', name: 'web-prod-01', ip: '10.1.1.10', os: 'RHEL 9', ram: '8192', status: 'Operational', owner: 'infra-team' },
  { sys_id: 'a1f0c002', name: 'web-prod-02', ip: '10.1.1.11', os: 'RHEL 9', ram: '8192', status: 'Operational', owner: 'infra-team' },
  { sys_id: 'a1f0c003', name: 'app-billing-01', ip: '10.1.2.20', os: 'Ubuntu 22.04', ram: '16384', status: 'Operational', owner: '' },
  { sys_id: 'a1f0c004', name: 'app-billing-02', ip: '10.1.2.21', os: 'Ubuntu 22.04', ram: '16384', status: 'Operational', owner: '' },
  { sys_id: 'a1f0c005', name: 'db-orders-01', ip: '10.1.3.30', os: 'RHEL 8', ram: '32768', status: 'Operational', owner: 'dba-team' },
  { sys_id: 'a1f0c006', name: 'db-orders-replica', ip: '10.1.3.31', os: 'RHEL 8', ram: '32768', status: 'Operational', owner: 'dba-team' },
  { sys_id: 'a1f0c007', name: 'win-ad-01', ip: '10.1.4.40', os: 'Windows Server 2019', ram: '16384', status: 'Operational', owner: 'winops' },
  { sys_id: 'a1f0c008', name: 'win-file-01', ip: '10.1.4.41', os: 'Windows Server 2022', ram: '8192', status: 'Non-Operational', owner: 'winops' },
  { sys_id: 'a1f0c009', name: 'svc-payments', ip: '', os: '', ram: '', status: 'Operational', owner: 'payments-team' },
  { sys_id: 'a1f0c010', name: 'svc-inventory', ip: '', os: '', ram: '', status: 'Operational', owner: '' },
  { sys_id: 'a1f0c011', name: 'db-analytics-01', ip: '10.1.3.50', os: 'Ubuntu 20.04', ram: '65536', status: 'Operational', owner: 'data-eng' },
  { sys_id: 'a1f0c012', name: 'win-web-legacy', ip: '10.1.4.60', os: 'Windows Server 2016', ram: '4096', status: 'Retired', owner: '' },
]

export const mockRelationships = [
  { parent_sys_id: 'a1f0c009', child_sys_id: 'a1f0c001', type: 'Runs on::Hosts' },
  { parent_sys_id: 'a1f0c009', child_sys_id: 'a1f0c002', type: 'Runs on::Hosts' },
  { parent_sys_id: 'a1f0c009', child_sys_id: 'a1f0c005', type: 'Depends on::Used by' },
  { parent_sys_id: 'a1f0c003', child_sys_id: 'a1f0c005', type: 'Depends on::Used by' },
  { parent_sys_id: 'a1f0c004', child_sys_id: 'a1f0c005', type: 'Depends on::Used by' },
  { parent_sys_id: 'a1f0c005', child_sys_id: 'a1f0c006', type: 'Replicates to::Replicates from' },
  { parent_sys_id: 'a1f0c010', child_sys_id: 'a1f0c003', type: 'Runs on::Hosts' },
  { parent_sys_id: 'a1f0c010', child_sys_id: 'a1f0c011', type: 'Depends on::Used by' },
]

// className drives node shape. source is where the messy record came from.
// operation is the IRE outcome. confidence is the AI mapping confidence (0-1).
export const mockTimeline = [
  { seq: 1, ts: '2026-06-14T09:00:04Z', name: 'web-prod-01', className: 'cmdb_ci_linux_server', operation: 'INSERT', source: 'vmware_export.xlsx', confidence: 0.97 },
  { seq: 2, ts: '2026-06-14T09:00:07Z', name: 'web-prod-02', className: 'cmdb_ci_linux_server', operation: 'INSERT', source: 'vmware_export.xlsx', confidence: 0.96 },
  { seq: 3, ts: '2026-06-14T09:00:11Z', name: 'db-orders-01', className: 'cmdb_ci_db_mysql_instance', operation: 'INSERT', source: 'solarwinds_dump.csv', confidence: 0.91 },
  { seq: 4, ts: '2026-06-14T09:00:15Z', name: 'WEB-PROD-01', className: 'cmdb_ci_linux_server', operation: 'NO_CHANGE', source: 'nmap_scan.csv', confidence: 0.88 },
  { seq: 5, ts: '2026-06-14T09:00:19Z', name: 'app-billing-01', className: 'cmdb_ci_appl', operation: 'INSERT', source: 'cmdb_legacy_tool', confidence: 0.83 },
  { seq: 6, ts: '2026-06-14T09:00:23Z', name: 'win-ad-01', className: 'cmdb_ci_win_server', operation: 'INSERT', source: 'ad_inventory.xlsx', confidence: 0.94 },
  { seq: 7, ts: '2026-06-14T09:00:27Z', name: 'db-orders-1', className: 'cmdb_ci_db_mysql_instance', operation: 'UPDATE', source: 'sccm_export.csv', confidence: 0.72 },
  { seq: 8, ts: '2026-06-14T09:00:31Z', name: 'svc-payments', className: 'cmdb_ci_service', operation: 'INSERT', source: 'app_registry.xlsx', confidence: 0.79 },
  { seq: 9, ts: '2026-06-14T09:00:36Z', name: 'app-billing-02', className: 'cmdb_ci_appl', operation: 'INSERT', source: 'cmdb_legacy_tool', confidence: 0.81 },
  { seq: 10, ts: '2026-06-14T09:00:40Z', name: 'db-orders-replica', className: 'cmdb_ci_db_mysql_instance', operation: 'INSERT', source: 'solarwinds_dump.csv', confidence: 0.9 },
  { seq: 11, ts: '2026-06-14T09:00:44Z', name: 'win-file-01', className: 'cmdb_ci_win_server', operation: 'INSERT', source: 'ad_inventory.xlsx', confidence: 0.86 },
  { seq: 12, ts: '2026-06-14T09:00:49Z', name: 'svc-inventory', className: 'cmdb_ci_service', operation: 'INSERT_AS_INCOMPLETE', source: 'app_registry.xlsx', confidence: 0.41 },
  { seq: 13, ts: '2026-06-14T09:00:53Z', name: 'winad01', className: 'cmdb_ci_win_server', operation: 'NO_CHANGE', source: 'nmap_scan.csv', confidence: 0.68 },
  { seq: 14, ts: '2026-06-14T09:00:58Z', name: 'db-analytics-01', className: 'cmdb_ci_db_mysql_instance', operation: 'INSERT', source: 'solarwinds_dump.csv', confidence: 0.89 },
  { seq: 15, ts: '2026-06-14T09:01:03Z', name: 'app-billing-01', className: 'cmdb_ci_appl', operation: 'UPDATE', source: 'nmap_scan.csv', confidence: 0.64 },
  { seq: 16, ts: '2026-06-14T09:01:08Z', name: 'win-web-legacy', className: 'cmdb_ci_win_server', operation: 'INSERT_AS_INCOMPLETE', source: 'sccm_export.csv', confidence: 0.38 },
  { seq: 17, ts: '2026-06-14T09:01:13Z', name: 'web-prod-02', className: 'cmdb_ci_linux_server', operation: 'NO_CHANGE', source: 'nmap_scan.csv', confidence: 0.85 },
  { seq: 18, ts: '2026-06-14T09:01:18Z', name: 'svc-payments', className: 'cmdb_ci_service', operation: 'UPDATE', source: 'app_registry_v2.xlsx', confidence: 0.77 },
  { seq: 19, ts: '2026-06-14T09:01:23Z', name: 'db-orders-01', className: 'cmdb_ci_db_mysql_instance', operation: 'NO_CHANGE', source: 'sccm_export.csv', confidence: 0.8 },
  { seq: 20, ts: '2026-06-14T09:01:29Z', name: 'win-file-server-01', className: 'cmdb_ci_win_server', operation: 'UPDATE', source: 'sccm_export.csv', confidence: 0.59 },
]

export const mockHealth = {
  score: 74,
  completeness: 68,
  correctness: 82,
  compliance: 71,
}
