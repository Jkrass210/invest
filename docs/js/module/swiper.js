function createSwiper(element, options) {
  if (!(element instanceof HTMLElement)) return null;
  if (element.swiper) return element.swiper;

  try {
    return new Swiper(element, options);
  } catch (error) {
    console.error('Не удалось инициализировать слайдер', element, error);
    return null;
  }
}

function initSwiperPreviewPair(root) {
  const mainEl = root.querySelector('.swiper-preview-top');
  const thumbsEl = root.querySelector('.swiper-preview-bottom');
  const nextBtn = root.querySelector('.swiper-btn-type-2.--next');
  const prevBtn = root.querySelector('.swiper-btn-type-2.--prev');

  const thumbs = createSwiper(thumbsEl, {
    speed: 600,
    watchSlidesProgress: true,
    watchOverflow: true,
    breakpoints: {
      0: {
        slidesPerView: 4.2,
        spaceBetween: 12,
      },
      1024: {
        slidesPerView: 3.6,
        spaceBetween: 12,
      },
      1250: {
        slidesPerView: 6,
        spaceBetween: 12,
      },
    },
    navigation: {
      nextEl: nextBtn,
      prevEl: prevBtn,
    },
    on: {
      init() {
        this.el.classList.remove('load');
      },
    },
  });

  const mainOptions = {
    slidesPerView: 1,
    effect: 'fade',
    fadeEffect: {
      crossFade: true,
    },
    speed: 600,
    on: {
      init() {
        this.el.classList.remove('load');
      },
    },
  };

  if (thumbs) {
    mainOptions.thumbs = {
      swiper: thumbs,
    };
  }

  const main = createSwiper(mainEl, mainOptions);

  return { main, thumbs };
}

function repairListingCardOffsets(swiper) {
  if (!swiper || swiper.destroyed || swiper.el.offsetWidth === 0) return;

  // Смещение NaN появляется, если слайдер посчитался при display: none.
  // Swiper считает такой offset уже заданным и больше не пересчитывает его.
  if (!Number.isFinite(swiper.translate)) swiper.translate = 0;
  swiper.slides.forEach((slide) => {
    slide.swiperSlideOffset = undefined;
  });
  swiper.update();
}

function initSwiperListingCard(slider) {
  const paginationEl = slider.querySelector('.swiper-listing-card-pagination');
  const desktopHoverQuery = window.matchMedia('(min-width: 992px)');

  const swiper = createSwiper(slider, {
    slidesPerView: 1,
    effect: 'fade',
    fadeEffect: {
      crossFade: true,
    },
    speed: 300,
    allowTouchMove: true,
    watchOverflow: true,
    breakpoints: {
      992: {
        allowTouchMove: false,
      },
    },
    pagination: paginationEl ? {
      el: paginationEl,
      clickable: false,
    } : undefined,
    on: {
      init() {
        this.el.classList.remove('load');
      },
    },
  });

  if (!swiper) return null;

  swiper.on('resize', () => {
    if (swiper.destroyed) return;
    if (!Number.isFinite(swiper.translate)) swiper.translate = 0;
    swiper.slides.forEach((slide) => {
      slide.swiperSlideOffset = undefined;
    });
  }, true);

  repairListingCardOffsets(swiper);

  const onMove = (event) => {
    if (!desktopHoverQuery.matches || swiper.destroyed) return;

    const rect = slider.getBoundingClientRect();
    const count = swiper.slides.length;
    if (!count || rect.width <= 0) return;

    const offsetX = event.clientX - rect.left;
    const index = Math.min(count - 1, Math.max(0, Math.floor((offsetX / rect.width) * count)));
    if (index !== swiper.activeIndex) swiper.slideTo(index);
  };

  const onLeave = () => {
    if (!desktopHoverQuery.matches || swiper.destroyed) return;
    if (swiper.activeIndex !== 0) swiper.slideTo(0);
  };

  slider.addEventListener('mousemove', onMove);
  slider.addEventListener('mouseleave', onLeave);

  return swiper;
}

export function initSwiperElement(slider) {
  if (!(slider instanceof HTMLElement)) return null;
  if (slider.swiper) return slider.swiper;

  const commonOptions = {};
  const uniqueOptions = { ...commonOptions };

  if (slider.classList.contains('swiper-preview-top') || slider.classList.contains('swiper-preview-bottom')) {
    const root = slider.closest('.swiper-preview');

    if (root instanceof HTMLElement) {
      const pair = initSwiperPreviewPair(root);
      return slider.classList.contains('swiper-preview-bottom') ? pair.thumbs : pair.main;
    }
  }

  if (slider.classList.contains('swiper-type-1')) {
    const nextBtn = slider.querySelector('.btn-swiper-type-1.--next');
    const prevBtn = slider.querySelector('.btn-swiper-type-1.--prev');

    return createSwiper(slider, {
      ...uniqueOptions,
      slidesPerView: 1,
      spaceBetween: 16,
      speed: 600,
      initialSlide: 1, // Стартуем со второго слайда (индекс 1)
      autoplay: {
        delay: 3000, // автопрокрутка каждые 3 секунды
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
      },
      breakpoints: {
        530: {
          slidesPerView: 1.2,
          spaceBetween: 16,
        },
        680: {
          slidesPerView: 2,
          spaceBetween: 16, 
        },
        991: {
          slidesPerView: 3.5,
          spaceBetween: 16,
        },
        1110: {
          slidesPerView: 4,
          spaceBetween: 20,
        },
        1400: {
          slidesPerView: 5,
          spaceBetween: 24,
        },
      },
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    });
  }

  if (slider.classList.contains('swiper-listing-card')) {
    return initSwiperListingCard(slider);
  }

  if (slider.classList.contains('swiper-listing-detail')) {
    const nextBtn = slider.querySelector('.btn-swiper-type-1.--next');
    const prevBtn = slider.querySelector('.btn-swiper-type-1.--prev');

    return createSwiper(slider, {
      ...uniqueOptions,
      slidesPerView: 2.1,
      spaceBetween: 8,
      speed: 600,
      watchOverflow: true,
      breakpoints: {
        991: {
          slidesPerView: 3.5,
          spaceBetween: 8,
        },
        1200: {
          slidesPerView: 4.5,
          spaceBetween: 12,
        },
      },
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    });
  }

  if (slider.classList.contains('swiper-type-2')) {
    const nextBtn = slider.querySelector('.btn-swiper-type-1.--next');
    const prevBtn = slider.querySelector('.btn-swiper-type-1.--prev');

    return createSwiper(slider, {
      ...uniqueOptions,
      slidesPerView: 'auto',
      spaceBetween: 56,
      speed: 600,
      navigation: {
        nextEl: nextBtn,
        prevEl: prevBtn,
      },
      on: {
        init() {
          this.el.classList.remove('load');
        },
      },
    });
  }


  return createSwiper(slider, uniqueOptions);
}

export function initSwiper() {
  const sliders = document.querySelectorAll('.swiper-container');

  sliders.forEach((slider) => {
    if (!(slider instanceof HTMLElement)) return;
    // Вкладки .js-swip-tabs сами запускают слайдер в момент показа.
    if (slider.closest('.js-swip-tabs')) return;

    try {
      initSwiperElement(slider);
    } catch (error) {
      console.error('Не удалось инициализировать слайдер', slider, error);
    }
  });
}
