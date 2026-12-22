import { refresh } from './app.js';

// Khởi tạo các biểu mẫu sau khi bản đồ và trạng thái chung đã sẵn sàng.
await import('./workflows.js');
await import('./operations.js');
await import('./offline.js');
await import('./public-directory.js');
await import('./workspaces.js');
await import('./login-ui.js');
const { loadMapFeatures } = await import('./map-editor.js');
await import('./map-location.js');
await import('./csv-import.js');
await import('./reports.js');
await import('./data-exchange.js');
const { showPage } = await import('./navigation.js');
const { loadPublicNotices } = await import('./public-directory.js');
void loadPublicNotices();
showPage();
void loadMapFeatures();
void refresh();
