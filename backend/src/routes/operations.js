import { phoneBook } from '../operations/phone-book.js';
import { partners, publicPartners } from '../operations/partners.js';
import { commandBoard } from '../operations/command-board.js';
import { reviewReport } from '../operations/review.js';
import { articles } from '../notices/articles.js';
import { dutyQueue } from '../operations/duty.js';
import { scanSite } from '../operations/qr.js';
import { stock } from '../operations/logistics.js';
import { priority } from '../realtime/priority.js';
import { field } from '../operations/field.js';
import { handleRescue } from '../operations/cau-cuu.js';
import { handleOrders } from '../operations/lenh.js';
import { handleSites } from '../operations/diem-so-tan.js';
import { handleStaff } from '../operations/can-bo.js';
import { currentIncident, handleIncidents } from '../operations/su-kien.js';
import { handlePublicNotices } from '../notices/controller.js';
import { handleMapFeatures } from '../maps/map-features.js';
import { handlePresence } from '../maps/map-presence.js';
import { readOperations } from './read-controller.js';
import { handleDirectory } from '../operations/danh-muc.js';
import { completeCitizenReport, handleCitizenStatus } from '../operations/citizen-status.js';
import { IncidentConflict } from '../db/incident-transaction.js';
export async function operations(req, path, res, json) {
  if (path === '/api/phone-book') return phoneBook(req, res, json);
  if (path === '/api/public-partners') return publicPartners(req, res, json);
  if (path === '/api/partners') return partners(req, res, json);
  if (path === '/api/chi-huy') return commandBoard(req, res, json);
  if (path === '/api/nhan-tin/xu-ly') return reviewReport(req, res, json);
  if (path === '/api/bai-viet') return articles(req, res, json);
  if (path === '/api/truc-ban') return dutyQueue(req, res, json);
  if (path === '/api/diem-danh') return await scanSite(req, json, res);
  if (path === '/api/tu-cuu-ho') return await stock(req, json, res);
  if (
    [
      '/api/visit',
      '/api/tra-cuu',
      '/api/push-confirm',
      '/api/push',
      '/api/nhat-ky',
      '/api/xuat-csv',
      '/api/da-doc',
    ].includes(path)
  )
    return await priority(req, path, json, res);
  if (['/api/nguy-co', '/api/duyet', '/api/nhan-tin', '/api/kho'].includes(path))
    return await field(req, path, json, res);
  if (path.startsWith('/api/dieu-hanh/')) {
    const incident = await currentIncident();
    req.incidentId = incident?.id || null;
    if (
      req.method === 'POST' &&
      !path.startsWith('/api/dieu-hanh/can-bo') &&
      !/^\/api\/dieu-hanh\/diem\/[\w-]+\/qr$/.test(path) &&
      (!incident || req.headers['x-incident-id'] !== incident.id)
    )
      throw new IncidentConflict();
  }
  if (req.method === 'GET' && (await readOperations(req, path, res, json)) !== false) return;
  if (path.startsWith('/api/vi-tri-chia-se')) {
    const handled = await handlePresence(req, path, json, res);
    if (handled !== false) return;
  }
  if (path.startsWith('/api/ban-do')) {
    const handled = await handleMapFeatures(req, path, json, res);
    if (handled !== false) return;
  }
  if (path === '/api/cong-dan/trang-thai') {
    const handled = await handleCitizenStatus(req, path, json, res);
    if (handled !== false) return;
  }
  if (path === '/api/thong-bao-cong-khai') {
    const handled = await handlePublicNotices(req, json, res);
    if (handled !== false) return;
  }
  if (path.startsWith('/api/danh-muc/')) {
    const handled = await handleDirectory(req, path, json, res);
    if (handled !== false) return;
  }
  if (path.startsWith('/api/su-kien/')) {
    const handled = await handleIncidents(req, path, json, res);
    if (handled !== false) return;
  }
  const completion = path.match(
    /^\/api\/dieu-hanh\/trang-thai\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i
  );
  if (completion && req.method === 'POST')
    return await completeCitizenReport(req, completion[1], json, res);
  if (path.startsWith('/api/dieu-hanh/diem') || path.startsWith('/api/dieu-hanh/thong-bao')) {
    const handled = await handleSites(req, path, json, res);
    if (handled !== false) return;
  }
  if (path.startsWith('/api/dieu-hanh/can-bo')) {
    const handled = await handleStaff(req, path, json, res);
    if (handled !== false) return;
  }
  if (path.startsWith('/api/dieu-hanh/lenh')) {
    const handled = await handleOrders(req, path, json, res);
    if (handled !== false) return;
  }
  if (path.startsWith('/api/dieu-hanh/')) {
    const handled = await handleRescue(req, path, json, res);
    if (handled !== false) return;
  }
  return false;
}
