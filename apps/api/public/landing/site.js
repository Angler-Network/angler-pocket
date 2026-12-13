// The motion of the page, as on the Angler landing: the rotating word, the alert stack, and GSAP entrances that load
// once the first frame is on screen. Without this file, or with reduced motion, every element is in its final place.
;(function () {
  'use strict'

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var desktop = window.matchMedia('(min-width: 768px)').matches

  // Runs fn once a frame is painted (two animation frames, then a task); a timer backs it up for a page with no frame.
  function afterFirstPaint(fn) {
    var done = false
    function run() {
      if (done) return
      done = true
      fn()
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        setTimeout(run, 0)
      })
    })
    setTimeout(run, 2000)
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script')
      script.src = src
      script.async = true
      script.onload = resolve
      script.onerror = reject
      document.head.appendChild(script)
    })
  }

  // ---------- Rotating word: the slot eases to each word's width, the words slide and blur in and out ----------
  var ROTATE_MS = 2200
  document.querySelectorAll('.rw').forEach(function (slot) {
    var words = slot.getAttribute('data-words').split('|')
    var sizers = words.map(function (word) {
      var sizer = document.createElement('span')
      sizer.className = 'rw-sizer'
      sizer.setAttribute('data-text', word)
      slot.appendChild(sizer)
      return sizer
    })
    var items = words.map(function (word, i) {
      var item = document.createElement('span')
      item.className = 'rw-word' + (i === 0 ? ' is-in' : '')
      item.setAttribute('data-text', word)
      slot.appendChild(item)
      return item
    })
    var spacer = slot.querySelector('.rw-spacer')
    var index = 0
    var widths = []
    function measure() {
      widths = sizers.map(function (sizer) {
        return sizer.offsetWidth
      })
      slot.style.width = widths[index] + 'px'
      spacer.style.visibility = 'hidden'
    }
    measure()
    if (document.fonts) document.fonts.ready.then(measure)
    window.addEventListener('resize', measure)
    if (reduced) return
    setInterval(function () {
      var previous = index
      index = (index + 1) % words.length
      items[previous].className = 'rw-word is-out'
      items[index].className = 'rw-word is-in'
      items.forEach(function (item, i) {
        if (i !== index && i !== previous) item.className = 'rw-word'
      })
      slot.style.width = widths[index] + 'px'
    }, ROTATE_MS)
  })

  // ---------- Alert stack: the newest card in front, the one before it steps back, the next waits off the front ----------
  var STACK_MS = 3400
  document.querySelectorAll('.nf').forEach(function (stack) {
    var cards = Array.prototype.slice.call(stack.querySelectorAll('.nf-card'))
    function measure() {
      var heights = cards.map(function (card) {
        return card.querySelector('.nf-inner').offsetHeight + 2
      })
      stack.style.setProperty('--nf-max', Math.max.apply(null, heights) + 'px')
      stack.style.setProperty('--nf-h', heights[newest] + 'px')
    }
    var newest = 0
    function place() {
      var n = cards.length
      cards.forEach(function (card, i) {
        var age = (newest - i + n) % n
        var slot = age === 0 ? 'front' : age === n - 1 && n > 2 ? 'enter' : age === 1 ? 'd1' : 'hidden'
        card.setAttribute('data-slot', slot)
        if (slot === 'front') card.removeAttribute('aria-hidden')
        else card.setAttribute('aria-hidden', 'true')
      })
      measure()
    }
    place()
    if (document.fonts) document.fonts.ready.then(measure)
    window.addEventListener('resize', measure)
    if (reduced || cards.length < 2) return
    var paused = false
    stack.addEventListener('mouseenter', function () {
      paused = true
    })
    stack.addEventListener('mouseleave', function () {
      paused = false
    })
    setInterval(function () {
      if (paused || document.visibilityState !== 'visible') return
      newest = (newest + 1) % cards.length
      place()
    }, STACK_MS)
  })

  // ---------- Nav: a stronger edge once the page is scrolled (not motion, so it applies with reduced motion too) ----------
  var nav = document.querySelector('.nav')
  function onScroll() {
    if (nav) nav.setAttribute('data-scrolled', window.scrollY > 40 ? 'true' : 'false')
  }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })

  function releaseIntro() {
    document.documentElement.classList.add('loader-released')
  }
  if (reduced || !desktop) releaseIntro()
  // If the motion never runs, the loader's CSS fallback clears it at 3 s; the scroll lock goes with it.
  setTimeout(releaseIntro, 3000)
  if (reduced) return

  afterFirstPaint(function () {
    loadScript('/assets/gsap.min.js')
      .then(function () {
        return Promise.all([loadScript('/assets/ScrollTrigger.min.js'), loadScript('/assets/CustomEase.min.js')])
      })
      .then(setup)
      .catch(releaseIntro)
  })

  function setup() {
    var gsap = window.gsap
    var ScrollTrigger = window.ScrollTrigger
    gsap.registerPlugin(ScrollTrigger, window.CustomEase)
    // The two curves of the Angler landing: a standard in-out, and the loader's quick start with a long settle.
    var C = window.CustomEase.create('angler-c', '0.44,0,0.56,1')
    var L = window.CustomEase.create('angler-l', '0.7,0.2,0.2,1')
    var settle = { duration: 0.4, ease: 'back.out(1.1)' }
    // An entrance starts once half of the element (or half the viewport, for a tall one) is on screen.
    function halfIn(el) {
      return function () {
        return 'top bottom-=' + Math.min(el.offsetHeight, window.innerHeight) / 2
      }
    }

    // ---------- Intro (desktop): the loader lifts the mark in and out while the hero arrives ----------
    if (desktop && document.querySelector('.loader')) {
      gsap
        .timeline()
        .fromTo('.loader-mark', { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: L }, 0.05)
        .to('.loader-mark', { y: -80, opacity: 0, duration: 0.7, ease: L }, 1.05)
        .to('.loader', { opacity: 0, duration: 0.7, ease: L }, 1.05)
        .set('.loader', { display: 'none' }, 1.75)
        .call(releaseIntro, [], 1.75)
        .fromTo('.nav', { opacity: 0.001 }, { opacity: 1, duration: 0.4, ease: C }, 1.2)
        .fromTo('[data-intro="copy"]', { y: 24, opacity: 0.001 }, { y: 0, opacity: 1, duration: 0.3, ease: C }, 1.1)
        .fromTo('[data-intro="actions"]', { y: 24, opacity: 0.001 }, { y: 0, opacity: 1, duration: 0.4, ease: C }, 1.6)
        .fromTo('[data-intro="media"]', { y: 64, opacity: 0.001 }, Object.assign({ y: 0, opacity: 1 }, settle), 2.0)
    } else {
      releaseIntro()
    }

    // ---------- Product stage: settles to full size as it scrolls in ----------
    gsap.utils.toArray('[data-stage]').forEach(function (stage) {
      gsap.fromTo(
        stage,
        { scale: 0.92 },
        { scale: 1, ease: 'none', scrollTrigger: { trigger: stage, start: 'top bottom', end: 'top 15%', scrub: 0.4 } },
      )
    })

    // ---------- Entrances: each element on its own trigger; siblings that enter together arrive a beat apart ----------
    gsap.utils.toArray('[data-reveal-group]').forEach(function (group) {
      group.querySelectorAll('.reveal').forEach(function (el, i) {
        gsap.fromTo(
          el,
          { y: 20, opacity: 0 },
          Object.assign({ y: 0, opacity: 1, delay: (i % 4) * 0.1 }, settle, {
            scrollTrigger: { trigger: el, start: halfIn(el), once: true, invalidateOnRefresh: true },
          }),
        )
      })
    })

    // ---------- Nav: hides on the way down, returns on the way up; never near the top ----------
    var previous = window.scrollY
    var pivot = previous
    var direction = 0
    var hidden = false
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: function (self) {
        var y = self.scroll()
        var next = Math.sign(y - previous)
        if (next && next !== direction) {
          pivot = previous
          direction = next
        }
        previous = y
        if (Math.abs(y - pivot) < 4) return
        var shouldHide = direction > 0 && y > 120
        if (shouldHide === hidden) return
        hidden = shouldHide
        gsap.to('.nav-wrap', { y: hidden ? -100 : 0, duration: 0.4, ease: C, overwrite: true })
      },
    })

    // ---------- Headings fill in letter by letter (desktop), split once the browser is idle ----------
    if (!desktop) return
    var idle =
      window.requestIdleCallback ||
      function (fn) {
        return setTimeout(fn, 300)
      }
    idle(function () {
      loadScript('/assets/SplitText.min.js').then(function () {
        gsap.registerPlugin(window.SplitText)
        gsap.utils.toArray('.sec-title').forEach(function (heading) {
          var split = window.SplitText.create(heading, { type: 'words,chars' })
          var chars = split.chars.filter(function (c) {
            return c.textContent.trim()
          })
          var tl = gsap.timeline({
            scrollTrigger: { trigger: heading, start: 'top bottom', end: 'bottom center', scrub: 0.3 },
          })
          chars.forEach(function (char, i) {
            tl.fromTo(
              char,
              { opacity: 0.12 },
              { opacity: 1, duration: 1 / chars.length, ease: 'none' },
              i / chars.length,
            )
          })
        })
      })
    })
  }
})()
