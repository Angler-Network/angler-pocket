// The motion of the page, as on the Angler landing: the rotating word, the alert stack, and GSAP entrances that load
// once the first frame is on screen. Without this file, or with reduced motion, every element is in its final place.
;(function () {
  'use strict'

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // How long after its planned end an entrance may still be running before the element is shown as it is at rest.
  var REVEAL_GRACE_MS = 1000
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

  // ---------- Hero loop: the files load only when the phone nears the screen; with reduced motion it waits for a tap ----------
  document.querySelectorAll('video[data-lazy]').forEach(function (video) {
    function load() {
      video.querySelectorAll('source[data-src]').forEach(function (source) {
        source.src = source.getAttribute('data-src')
      })
      video.load()
    }
    if (reduced) {
      video.removeAttribute('autoplay')
      video.preload = 'none'
      video.controls = true
      load()
      return
    }
    if (!('IntersectionObserver' in window)) return load()
    var observer = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return
        observer.disconnect()
        load()
      },
      { rootMargin: '200px' },
    )
    observer.observe(video)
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
    // An element stays visible until its entrance starts: the hidden state is set only then, and a timer shows it again
    // if the tween does not finish, so a trigger that never fires or a stalled frame loop never leaves it hidden.
    gsap.utils.toArray('[data-reveal-group]').forEach(function (group) {
      group.querySelectorAll('.reveal').forEach(function (el, i) {
        var delay = (i % 4) * 0.1
        ScrollTrigger.create({
          trigger: el,
          start: 'top bottom',
          once: true,
          onEnter: function () {
            if (el.getBoundingClientRect().bottom < 0) return
            gsap.fromTo(el, { y: 20, opacity: 0 }, Object.assign({ y: 0, opacity: 1, delay: delay }, settle))
            setTimeout(
              function () {
                gsap.set(el, { clearProps: 'opacity,transform' })
              },
              (delay + settle.duration) * 1000 + REVEAL_GRACE_MS,
            )
          },
        })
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
          // Full ink by the time the whole heading is on screen; clamp() keeps both ends inside the scroll range.
          var tl = gsap.timeline({
            scrollTrigger: {
              trigger: heading,
              start: 'clamp(top bottom)',
              end: 'clamp(bottom bottom)',
              scrub: 0.3,
            },
          })
          chars.forEach(function (char, i) {
            tl.fromTo(
              char,
              { opacity: 0.12 },
              { opacity: 1, duration: 1 / chars.length, ease: 'none' },
              i / chars.length,
            )
          })
          // Once the heading has been fully on screen it stays inked, even if the trigger was measured on another layout.
          var seen = new IntersectionObserver(
            function (entries) {
              if (!entries[0].isIntersecting || entries[0].intersectionRatio < 0.99) return
              seen.disconnect()
              tl.scrollTrigger.kill()
              gsap.to(tl, { progress: 1, duration: 0.3, ease: 'none' })
            },
            { threshold: [0.99] },
          )
          seen.observe(heading)
        })
      })
    })
  }
})()
