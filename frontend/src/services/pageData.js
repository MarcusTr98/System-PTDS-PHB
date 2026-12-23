import { loadMetrics } from '../composables/useIncident.js';
import { loadRescues, loadOrders } from '../composables/useDispatch.js';
import { loadSites } from '../composables/useSites.js';
import { loadWorkspace, loadNotifications } from '../composables/useWorkspace.js';
import { loadStaffDirectory } from '../composables/useStaff.js';
export const loaders = {
  overview: () => Promise.all([loadMetrics(), loadRescues(true)]),
  rescue: loadRescues,
  orders: loadOrders,
  sites: loadSites,
  staff: loadStaffDirectory,
  notifications: loadNotifications,
  workspaces: () => Promise.all([loadWorkspace(), loadNotifications()]),
};
