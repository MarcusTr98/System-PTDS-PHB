import { h, render } from 'vue';
import MapContact from '../components/MapContact.vue';
export function contactPopup(marker, props) {
  const root = document.createElement('div');
  marker.bindPopup(root, { maxWidth: 280 });
  marker.on('popupopen', () => {
    render(
      h(MapContact, {
        ...props,
        onResize: () => {
          if (marker.isPopupOpen()) marker.getPopup().update();
        },
      }),
      root
    );
    marker.getPopup().update();
  });
  marker.on('popupclose', () => render(null, root));
  return marker;
}
