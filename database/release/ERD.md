# Quan hệ bảng public

```mermaid
erDiagram
  activity_log {
    bigint id PK
    timestamp_with_time_zone at
    text actor
    text method
    text route
    integer status
    text target
  }
  areas {
    uuid id PK
    text code UK
    text name
    jsonb boundary
    text source
    timestamp_with_time_zone verified_at
    boolean is_example
    timestamp_with_time_zone created_at
  }
  assignments {
    uuid id PK
    uuid sos_id FK
    uuid team_id FK
    timestamp_with_time_zone assigned_at
    timestamp_with_time_zone accepted_at
    timestamp_with_time_zone completed_at
    text outcome
    timestamp_with_time_zone created_at
  }
  sos_reports ||..o{ assignments : sos_id
  teams ||..o{ assignments : team_id
  audit_events {
    uuid id PK
    uuid actor_id FK
    text action
    text entity_type
    uuid entity_id
    timestamp_with_time_zone occurred_at
    text summary
    timestamp_with_time_zone created_at
    uuid former_actor_id
  }
  staff |o..o{ audit_events : actor_id
  cabinet_items {
    uuid id PK
    uuid cabinet_id FK
    text item_name
    integer quantity
    timestamp_with_time_zone checked_at
    timestamp_with_time_zone created_at
  }
  cabinets ||..o{ cabinet_items : cabinet_id
  cabinet_log {
    bigint id PK
    uuid cabinet_id
    text cabinet_name
    text item
    integer before_count
    integer after_count
    text action
    text actor
    text note
    timestamp_with_time_zone recorded_at
    uuid request_id UK
  }
  cabinet_reports {
    uuid id PK
    uuid cabinet_id FK
    uuid incident_id FK
    text kind
    text message
    text status
    timestamp_with_time_zone received_at
    timestamp_with_time_zone created_at
  }
  cabinets ||..o{ cabinet_reports : cabinet_id
  incidents |o..o{ cabinet_reports : incident_id
  cabinets {
    uuid id PK
    text code UK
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
    uuid id PK
    uuid incident_id FK
    text request_id UK
    text status
    integer people_count
    uuid area_id FK
    double_precision latitude
    double_precision longitude
    text landmark
    text details
    timestamp_with_time_zone created_at
    timestamp_with_time_zone completed_at
    timestamp_with_time_zone accepted_at
    uuid accepted_by FK
    text receipt_hash UK
    timestamp_with_time_zone updated_at
    boolean urgent
    timestamp_with_time_zone transferred_at
    text duty_result
    text duty_completed_by
    text duty_transferred_by
    text duty_accepted_by
    text submission_hash
    character_varying_16_ callback_phone
    text case_kind
    text point_role
    jsonb verification
    jsonb briefing
    jsonb directive
    text scene_photo
  }
  users |o..o{ citizen_status_reports : accepted_by
  areas |o..o{ citizen_status_reports : area_id
  incidents |o..o{ citizen_status_reports : incident_id
  emergency_alerts {
    uuid id PK
    text topic
    text title
    text scope
    text body
    timestamp_with_time_zone published_at
    timestamp_with_time_zone expires_at
    timestamp_with_time_zone withdrawn_at
  }
  field_hazards {
    uuid id PK
    uuid incident_id FK
    text kind
    text note
    double_precision lat
    double_precision lng
    timestamp_with_time_zone created_at
    boolean approved
    text reviewer
    timestamp_with_time_zone reviewed_at
  }
  incidents ||..o{ field_hazards : incident_id
  help_jobs {
    uuid report_id FK, PK
    timestamp_with_time_zone due
    integer attempts
    text__ delivered
    boolean push_failed
    uuid ack_token
    timestamp_with_time_zone confirmed_at
    timestamp_with_time_zone sent_at
  }
  citizen_status_reports ||--o| help_jobs : report_id
  households {
    uuid id PK
    uuid area_id FK
    text code UK
    integer member_count
    text contact
    text assistance_notes
    date retention_until
    timestamp_with_time_zone created_at
  }
  areas ||..o{ households : area_id
  incidents {
    uuid id PK
    text name
    text mode
    text status
    timestamp_with_time_zone starts_at
    timestamp_with_time_zone ends_at
    text type
    timestamp_with_time_zone created_at
  }
  landmarks {
    uuid id PK
    uuid area_id FK
    text name
    text kind
    double_precision latitude
    double_precision longitude
    timestamp_with_time_zone verified_at
    timestamp_with_time_zone created_at
  }
  areas |o..o{ landmarks : area_id
  legacy_bridges_022 {
    uuid id PK
    text code UK
    text name
    text route
    double_precision latitude
    double_precision longitude
    text note
    integer life_jackets
  }
  login_limits {
    bytea bucket PK
    integer attempts
    timestamp_with_time_zone until_at
  }
  login_sessions {
    bytea token_hash PK
    uuid account_id FK
    jsonb state
    bigint expires
    bigint deadline
    integer failures
  }
  users ||..o{ login_sessions : account_id
  map_features {
    uuid id PK
    text name
    jsonb geometry
    boolean published
    timestamp_with_time_zone created_at
    text symbol
    uuid demo_area_id FK, UK
    text marker_origin
  }
  areas |o..o| map_features : demo_area_id
  notifications {
    uuid id PK
    uuid incident_id FK
    text event_type
    text recipient_ref
    text channel
    text status
    integer attempts
    timestamp_with_time_zone next_attempt_at
    timestamp_with_time_zone sent_at
    timestamp_with_time_zone created_at
  }
  incidents ||..o{ notifications : incident_id
  order_recipients {
    uuid id PK
    uuid order_id FK
    uuid area_id FK
    timestamp_with_time_zone acknowledged_at
    text report
    timestamp_with_time_zone reported_at
    timestamp_with_time_zone created_at
    uuid acknowledged_by FK
    uuid reported_by FK
    uuid ack_staff
    uuid report_staff
    jsonb result_data
    jsonb progress
  }
  users |o..o{ order_recipients : acknowledged_by
  areas ||..o{ order_recipients : area_id
  orders ||..o{ order_recipients : order_id
  users |o..o{ order_recipients : reported_by
  order_templates {
    uuid id PK
    text name
    text content
    integer version
    timestamp_with_time_zone created_at
  }
  orders {
    uuid id PK
    uuid incident_id FK
    uuid template_id FK
    text title
    text summary
    text status
    uuid approved_by FK
    timestamp_with_time_zone published_at
    uuid supersedes_id FK
    timestamp_with_time_zone created_at
    uuid source_report_id FK
  }
  staff |o..o{ orders : approved_by
  incidents ||..o{ orders : incident_id
  citizen_status_reports |o..o{ orders : source_report_id
  orders |o..o{ orders : supersedes_id
  order_templates |o..o{ orders : template_id
  partner_requests {
    uuid id PK
    uuid incident_id FK
    uuid ticket_id FK
    uuid partner_id FK
    text unit_name
    text request
    text result
    timestamp_with_time_zone created_at
    timestamp_with_time_zone finished_at
  }
  incidents ||..o{ partner_requests : incident_id
  partners ||..o{ partner_requests : partner_id
  citizen_status_reports |o..o{ partner_requests : ticket_id
  partners {
    uuid id PK
    text name
    text category
    jsonb details
    integer version
    boolean archived
  }
  portal_articles {
    uuid id PK
    text title
    text body
    bytea photo
    text caption
    timestamp_with_time_zone published_at
    integer revision
    boolean featured
    text category
  }
  public_notices {
    uuid id PK
    text title
    text body
    timestamp_with_time_zone published_at
    timestamp_with_time_zone expires_at
  }
  push_devices {
    text endpoint PK
    uuid user_id FK
    jsonb subscription
    timestamp_with_time_zone registered_at
  }
  users ||..o{ push_devices : user_id
  push_keys {
    boolean singleton PK
    text public_key
    text private_key
  }
  report_reads {
    uuid user_id FK, PK
    uuid report_id FK, PK
    timestamp_with_time_zone read_at
  }
  citizen_status_reports ||--o{ report_reads : report_id
  users ||--o{ report_reads : user_id
  report_versions {
    uuid id PK
    uuid incident_id FK
    text author
    text content
    jsonb snapshot
    timestamp_with_time_zone created_at
  }
  incidents ||..o{ report_versions : incident_id
  road_conditions {
    uuid id PK
    uuid incident_id FK
    jsonb geometry
    text description
    text status
    uuid verified_by FK
    timestamp_with_time_zone verified_at
    timestamp_with_time_zone expires_at
    timestamp_with_time_zone created_at
  }
  incidents ||..o{ road_conditions : incident_id
  staff |o..o{ road_conditions : verified_by
  routes {
    uuid id PK
    uuid area_id FK
    uuid site_id FK
    jsonb geometry
    timestamp_with_time_zone surveyed_at
    timestamp_with_time_zone approved_at
    timestamp_with_time_zone created_at
  }
  areas ||..o{ routes : area_id
  sites ||..o{ routes : site_id
  safe_reports {
    uuid id PK
    uuid incident_id FK
    uuid area_id FK
    uuid household_id FK
    integer count
    text client_request_id UK
    timestamp_with_time_zone received_at
    timestamp_with_time_zone created_at
  }
  areas ||..o{ safe_reports : area_id
  households |o..o{ safe_reports : household_id
  incidents ||..o{ safe_reports : incident_id
  schema_migrations {
    text filename PK
    text checksum
    timestamp_with_time_zone applied_at
  }
  shelter_visits {
    uuid id PK
    uuid incident_id FK
    uuid site_id FK
    uuid household_id FK
    text direction
    integer count
    text client_request_id UK
    timestamp_with_time_zone recorded_at
    uuid operator_id FK
    timestamp_with_time_zone created_at
    text qr_hash
  }
  households |o..o{ shelter_visits : household_id
  incidents ||..o{ shelter_visits : incident_id
  staff |o..o{ shelter_visits : operator_id
  sites ||..o{ shelter_visits : site_id
  site_areas {
    uuid id PK
    uuid site_id FK
    uuid area_id FK
    integer priority
    timestamp_with_time_zone created_at
  }
  areas ||..o{ site_areas : area_id
  sites ||..o{ site_areas : site_id
  site_needs {
    uuid id PK
    uuid incident_id FK
    uuid site_id FK
    text category
    integer quantity
    text unit
    text status
    timestamp_with_time_zone created_at
  }
  incidents ||..o{ site_needs : incident_id
  sites ||..o{ site_needs : site_id
  sites {
    uuid id PK
    text code UK
    text name
    text address
    double_precision latitude
    double_precision longitude
    integer capacity
    uuid manager_id FK
    timestamp_with_time_zone surveyed_at
    boolean is_example
    timestamp_with_time_zone created_at
    jsonb assumptions
    text manager
    text approach
    text photo
    uuid qr_key UK
    boolean qr_enabled
  }
  staff |o..o{ sites : manager_id
  sos_reports {
    uuid id PK
    uuid incident_id FK
    text client_request_id UK
    uuid area_id FK
    double_precision latitude
    double_precision longitude
    text landmark
    integer people_count
    text notes
    text status
    text priority
    uuid parent_id FK
    timestamp_with_time_zone received_at
    timestamp_with_time_zone created_at
    uuid citizen_report_id FK, UK
    text outcome
  }
  areas |o..o{ sos_reports : area_id
  citizen_status_reports |o..o| sos_reports : citizen_report_id
  incidents ||..o{ sos_reports : incident_id
  sos_reports |o..o{ sos_reports : parent_id
  staff {
    uuid id PK
    text name
    text role FK
    boolean active
    boolean is_example
    timestamp_with_time_zone created_at
    text demo_key UK
    text login_phone UK
  }
  work_roles ||..o{ staff : role
  staff_assignments {
    uuid id PK
    uuid staff_id FK
    uuid area_id FK
    text role FK
    timestamp_with_time_zone starts_at
    timestamp_with_time_zone ends_at
    timestamp_with_time_zone created_at
  }
  areas ||..o{ staff_assignments : area_id
  work_roles ||..o{ staff_assignments : role
  staff ||..o{ staff_assignments : staff_id
  staff_work_roles {
    uuid staff_id FK, PK
    text role_code FK, PK
  }
  work_roles ||--o{ staff_work_roles : role_code
  staff ||--o{ staff_work_roles : staff_id
  teams {
    uuid id PK
    text name
    text contact
    text availability
    boolean is_example
    timestamp_with_time_zone created_at
  }
  trusted_devices {
    bytea token_hash PK
    uuid account_id FK
    timestamp_with_time_zone expires_at
  }
  users ||..o{ trusted_devices : account_id
  users {
    uuid id PK
    text username UK
    uuid staff_id FK, UK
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
  staff |o..o| users : staff_id
  work_roles {
    text code PK
    text name
    text description
  }
```
