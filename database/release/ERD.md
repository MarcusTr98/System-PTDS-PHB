# Quan hệ bảng public

```mermaid
erDiagram
  activity_log {
    bigint id
    timestamp_with_time_zone at
    text actor
    text method
    text route
    integer status
    text target
  }
  areas {
    uuid id
    text code
    text name
    jsonb boundary
    text source
    timestamp_with_time_zone verified_at
    boolean is_example
    timestamp_with_time_zone created_at
  }
  assignments {
    uuid id
    uuid sos_id
    uuid team_id
    timestamp_with_time_zone assigned_at
    timestamp_with_time_zone accepted_at
    timestamp_with_time_zone completed_at
    text outcome
    timestamp_with_time_zone created_at
  }
  sos_reports ||--o{ assignments : sos_id
  teams ||--o{ assignments : team_id
  audit_events {
    uuid id
    uuid actor_id
    text action
    text entity_type
    uuid entity_id
    timestamp_with_time_zone occurred_at
    text summary
    timestamp_with_time_zone created_at
    uuid former_actor_id
  }
  staff |o--o{ audit_events : actor_id
  cabinet_items {
    uuid id
    uuid cabinet_id
    text item_name
    integer quantity
    timestamp_with_time_zone checked_at
    timestamp_with_time_zone created_at
  }
  cabinets ||--o{ cabinet_items : cabinet_id
  cabinet_log {
    bigint id
    uuid cabinet_id
    text cabinet_name
    text item
    integer before_count
    integer after_count
    text action
    text actor
    text note
    timestamp_with_time_zone recorded_at
    uuid request_id
  }
  cabinet_reports {
    uuid id
    uuid cabinet_id
    uuid incident_id
    text kind
    text message
    text status
    timestamp_with_time_zone received_at
    timestamp_with_time_zone created_at
  }
  cabinets ||--o{ cabinet_reports : cabinet_id
  incidents |o--o{ cabinet_reports : incident_id
  cabinets {
    uuid id
    text code
    text name
    double_precision latitude
    double_precision longitude
    text status
    timestamp_with_time_zone inspected_at
    timestamp_with_time_zone created_at
    text route
    text note
  }
  citizen_status_reports {
    uuid id
    uuid incident_id
    text request_id
    text status
    integer people_count
    uuid area_id
    double_precision latitude
    double_precision longitude
    text landmark
    text details
    timestamp_with_time_zone created_at
    timestamp_with_time_zone completed_at
    timestamp_with_time_zone accepted_at
    uuid accepted_by
    text receipt_hash
    timestamp_with_time_zone updated_at
    boolean urgent
  }
  users |o--o{ citizen_status_reports : accepted_by
  areas |o--o{ citizen_status_reports : area_id
  incidents ||--o{ citizen_status_reports : incident_id
  field_hazards {
    uuid id
    uuid incident_id
    text kind
    text note
    double_precision lat
    double_precision lng
    timestamp_with_time_zone created_at
    boolean approved
    text reviewer
    timestamp_with_time_zone reviewed_at
  }
  incidents ||--o{ field_hazards : incident_id
  help_jobs {
    uuid report_id
    timestamp_with_time_zone due
    integer attempts
    text__ delivered
  }
  citizen_status_reports ||--o| help_jobs : report_id
  households {
    uuid id
    uuid area_id
    text code
    integer member_count
    text contact
    text assistance_notes
    date retention_until
    timestamp_with_time_zone created_at
  }
  areas ||--o{ households : area_id
  incidents {
    uuid id
    text name
    text mode
    text status
    timestamp_with_time_zone starts_at
    timestamp_with_time_zone ends_at
    text type
    timestamp_with_time_zone created_at
  }
  landmarks {
    uuid id
    uuid area_id
    text name
    text kind
    double_precision latitude
    double_precision longitude
    timestamp_with_time_zone verified_at
    timestamp_with_time_zone created_at
  }
  areas |o--o{ landmarks : area_id
  legacy_bridges_022 {
    uuid id
    text code
    text name
    text route
    double_precision latitude
    double_precision longitude
    text note
    integer life_jackets
  }
  login_limits {
    bytea bucket
    integer attempts
    timestamp_with_time_zone until_at
  }
  login_sessions {
    bytea token_hash
    uuid account_id
    jsonb state
    bigint expires
    bigint deadline
    integer failures
  }
  users ||--o{ login_sessions : account_id
  map_features {
    uuid id
    text name
    jsonb geometry
    boolean published
    timestamp_with_time_zone created_at
    text symbol
    uuid demo_area_id
    text marker_origin
  }
  areas |o--o| map_features : demo_area_id
  notifications {
    uuid id
    uuid incident_id
    text event_type
    text recipient_ref
    text channel
    text status
    integer attempts
    timestamp_with_time_zone next_attempt_at
    timestamp_with_time_zone sent_at
    timestamp_with_time_zone created_at
  }
  incidents ||--o{ notifications : incident_id
  order_recipients {
    uuid id
    uuid order_id
    uuid area_id
    timestamp_with_time_zone acknowledged_at
    text report
    timestamp_with_time_zone reported_at
    timestamp_with_time_zone created_at
    uuid acknowledged_by
    uuid reported_by
    uuid ack_staff
    uuid report_staff
  }
  users |o--o{ order_recipients : acknowledged_by
  areas ||--o{ order_recipients : area_id
  orders ||--o{ order_recipients : order_id
  users |o--o{ order_recipients : reported_by
  order_templates {
    uuid id
    text name
    text content
    integer version
    timestamp_with_time_zone created_at
  }
  orders {
    uuid id
    uuid incident_id
    uuid template_id
    text title
    text summary
    text status
    uuid approved_by
    timestamp_with_time_zone published_at
    uuid supersedes_id
    timestamp_with_time_zone created_at
  }
  staff |o--o{ orders : approved_by
  incidents ||--o{ orders : incident_id
  orders |o--o{ orders : supersedes_id
  order_templates |o--o{ orders : template_id
  public_notices {
    uuid id
    text title
    text body
    timestamp_with_time_zone published_at
  }
  push_devices {
    text endpoint
    uuid user_id
    jsonb subscription
    timestamp_with_time_zone registered_at
  }
  users ||--o{ push_devices : user_id
  push_keys {
    boolean singleton
    text public_key
    text private_key
  }
  report_reads {
    uuid user_id
    uuid report_id
    timestamp_with_time_zone read_at
  }
  citizen_status_reports ||--o{ report_reads : report_id
  users ||--o{ report_reads : user_id
  report_versions {
    uuid id
    uuid incident_id
    text author
    text content
    jsonb snapshot
    timestamp_with_time_zone created_at
  }
  incidents ||--o{ report_versions : incident_id
  road_conditions {
    uuid id
    uuid incident_id
    jsonb geometry
    text description
    text status
    uuid verified_by
    timestamp_with_time_zone verified_at
    timestamp_with_time_zone expires_at
    timestamp_with_time_zone created_at
  }
  incidents ||--o{ road_conditions : incident_id
  staff |o--o{ road_conditions : verified_by
  routes {
    uuid id
    uuid area_id
    uuid site_id
    jsonb geometry
    timestamp_with_time_zone surveyed_at
    timestamp_with_time_zone approved_at
    timestamp_with_time_zone created_at
  }
  areas ||--o{ routes : area_id
  sites ||--o{ routes : site_id
  safe_reports {
    uuid id
    uuid incident_id
    uuid area_id
    uuid household_id
    integer count
    text client_request_id
    timestamp_with_time_zone received_at
    timestamp_with_time_zone created_at
  }
  areas ||--o{ safe_reports : area_id
  households |o--o{ safe_reports : household_id
  incidents ||--o{ safe_reports : incident_id
  schema_migrations {
    text filename
    text checksum
    timestamp_with_time_zone applied_at
  }
  shelter_visits {
    uuid id
    uuid incident_id
    uuid site_id
    uuid household_id
    text direction
    integer count
    text client_request_id
    timestamp_with_time_zone recorded_at
    uuid operator_id
    timestamp_with_time_zone created_at
    text qr_hash
  }
  households |o--o{ shelter_visits : household_id
  incidents ||--o{ shelter_visits : incident_id
  staff |o--o{ shelter_visits : operator_id
  sites ||--o{ shelter_visits : site_id
  site_areas {
    uuid id
    uuid site_id
    uuid area_id
    integer priority
    timestamp_with_time_zone created_at
  }
  areas ||--o{ site_areas : area_id
  sites ||--o{ site_areas : site_id
  site_needs {
    uuid id
    uuid incident_id
    uuid site_id
    text category
    integer quantity
    text unit
    text status
    timestamp_with_time_zone created_at
  }
  incidents ||--o{ site_needs : incident_id
  sites ||--o{ site_needs : site_id
  sites {
    uuid id
    text code
    text name
    text address
    double_precision latitude
    double_precision longitude
    integer capacity
    uuid manager_id
    timestamp_with_time_zone surveyed_at
    boolean is_example
    timestamp_with_time_zone created_at
    jsonb assumptions
    text manager
    text approach
    text photo
    uuid qr_key
    boolean qr_enabled
  }
  staff |o--o{ sites : manager_id
  sos_reports {
    uuid id
    uuid incident_id
    text client_request_id
    uuid area_id
    double_precision latitude
    double_precision longitude
    text landmark
    integer people_count
    text notes
    text status
    text priority
    uuid parent_id
    timestamp_with_time_zone received_at
    timestamp_with_time_zone created_at
    uuid citizen_report_id
    text outcome
  }
  areas |o--o{ sos_reports : area_id
  citizen_status_reports |o--o| sos_reports : citizen_report_id
  incidents ||--o{ sos_reports : incident_id
  sos_reports |o--o{ sos_reports : parent_id
  staff {
    uuid id
    text name
    text role
    boolean active
    boolean is_example
    timestamp_with_time_zone created_at
    text demo_key
    text login_phone
  }
  work_roles ||--o{ staff : role
  staff_assignments {
    uuid id
    uuid staff_id
    uuid area_id
    text role
    timestamp_with_time_zone starts_at
    timestamp_with_time_zone ends_at
    timestamp_with_time_zone created_at
  }
  areas ||--o{ staff_assignments : area_id
  work_roles ||--o{ staff_assignments : role
  staff ||--o{ staff_assignments : staff_id
  staff_work_roles {
    uuid staff_id
    text role_code
  }
  work_roles ||--o{ staff_work_roles : role_code
  staff ||--o{ staff_work_roles : staff_id
  teams {
    uuid id
    text name
    text contact
    text availability
    boolean is_example
    timestamp_with_time_zone created_at
  }
  users {
    uuid id
    text username
    uuid staff_id
    text access_group
    boolean enabled
    timestamp_with_time_zone last_login_at
    timestamp_with_time_zone created_at
    text password_hash
    text totp_secret
    bigint totp_step
    timestamp_with_time_zone activation_until
    bigint auth_version
  }
  staff |o--o| users : staff_id
  work_roles {
    text code
    text name
    text description
  }
```
