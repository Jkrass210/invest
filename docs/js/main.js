import { testWebP } from './module/testWebP.js';
import { initCustomScroll } from './module/scroll.js';
import { initCustomScrollHorizontal } from './module/scroll-horizontal.js';
import { initTrackingScroll } from './module/tracking-scroll.js';
import { initBurgerMenu } from './module/initBurgerMenu.js';
import { initHeaderHeight } from './module/initHeaderHeight.js';
import { initSwipTabs } from './module/initSwipTabs.js';
import { initFilter } from './module/initfilter.js';
import { initSwiper } from './module/swiper.js';
import { initDropDown3 } from './module/initDropDown3.js';
import { initTabsType3 } from './module/initTabsType3.js';
import { initInputPass } from './module/initInputPass.js';
import { initEntrRegistr } from './module/initjsEntrRegistr.js';
import './module/initAccordion1.js';
import { initModal } from './module/initModal.js';
import { initModalVideo } from './module/initModalVideo.js';
import { initOpenModalRegistr } from './module/initOpenModalRegistr.js';
import { initCreateStep } from './module/initCreateStep.js';
import { initMaterialsGallery } from './module/initMaterialsGallery.js';
import { initFormValidation } from './module/initFormValidation.js';


function syncHeaderMenuScroll() {
  const root = document.querySelector('.header__menu-scroll');
  if (!(root instanceof HTMLElement)) return;

  const menu = root.closest('.header__menu');
  if (!(menu instanceof HTMLElement)) return;
  if (window.getComputedStyle(menu).position !== 'fixed') return;

  initCustomScroll(root);
}

if ('ResizeObserver' in window) {
  const headerScrollObserver = new ResizeObserver(() => {
    syncHeaderMenuScroll();
  });

  headerScrollObserver.observe(document.documentElement);
}

testWebP(function (support) {
  if (support == true) {
    document.querySelector('body').classList.add('webp');
    console.log("выполнился webp")
  } else {
    document.querySelector('body').classList.add('no-webp');
  }
});

initHeaderHeight();
syncHeaderMenuScroll();
initCustomScrollHorizontal();
initTrackingScroll();
initBurgerMenu();
initSwipTabs();
initFilter();
initTabsType3();
initSwiper();
initDropDown3();
initInputPass();
initEntrRegistr();
initModal();
initModalVideo();
initOpenModalRegistr();
initCreateStep();
initMaterialsGallery();
initFormValidation();