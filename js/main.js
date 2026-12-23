const revealEls = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.15 });
revealEls.forEach(el => observer.observe(el));

// Highlight the nav link for the section currently on screen
const navLinks = document.querySelectorAll('nav ul a');
const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const link = document.querySelector(`nav ul a[href="#${entry.target.id}"]`);
        if (!link) return;
        navLinks.forEach(a => {
            a.classList.remove('is-active');
            a.removeAttribute('aria-current');
        });
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'true');
        // On phones the link row scrolls sideways; keep the active link in view
        const list = link.closest('ul');
        if (list.scrollWidth > list.clientWidth) {
            list.scrollTo({ left: link.parentElement.offsetLeft - list.offsetLeft, behavior: 'smooth' });
        }
    });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));

// Light/dark toggle; the choice is saved so it sticks between visits
const themeToggle = document.querySelector('.theme-toggle');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
themeToggle.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
        localStorage.setItem('theme', next);
    } catch (e) {}
});

// Type out each tech name in the hero, then delete it and move to the next
const typed = document.querySelector('.hero-typed .typed');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (typed && !reduceMotion) {
    const words = typed.dataset.words.split('|');
    let wordIndex = 0;
    let charCount = words[0].length;
    let deleting = true;
    const tick = () => {
        const word = words[wordIndex];
        charCount += deleting ? -1 : 1;
        typed.textContent = word.slice(0, charCount);
        let delay = deleting ? 45 : 90;
        if (!deleting && charCount === word.length) {
            deleting = true;
            delay = 1800;
        } else if (deleting && charCount === 0) {
            deleting = false;
            wordIndex = (wordIndex + 1) % words.length;
            delay = 300;
        }
        setTimeout(tick, delay);
    };
    setTimeout(tick, 1800);
}

// Project screenshot carousels: arrows step one image, swiping works through scroll-snap
document.querySelectorAll('.project-gallery').forEach(gallery => {
    const track = gallery.querySelector('.gallery-track');
    const total = track.children.length;
    const prev = gallery.querySelector('.gallery-prev');
    const next = gallery.querySelector('.gallery-next');
    const count = gallery.querySelector('.gallery-count');
    if (total <= 1) {
        gallery.classList.add('is-single');
        return;
    }
    const update = () => {
        const index = Math.round(track.scrollLeft / track.clientWidth);
        count.textContent = `${index + 1} / ${total}`;
        prev.disabled = index === 0;
        next.disabled = index === total - 1;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth }));
    next.addEventListener('click', () => track.scrollBy({ left: track.clientWidth }));
    track.addEventListener('scroll', update, { passive: true });
    update();
});

// Buddy: a small cartoon girl who walks down each timeline as you scroll,
// and pops up on top of buttons when they are hovered, tapped or focused
const buddySvg = `
<svg class="buddy" viewBox="0 0 40 56" aria-hidden="true" focusable="false">
    <ellipse cx="20" cy="54" rx="9" ry="1.8" fill="rgba(0, 0, 0, 0.15)"/>
    <g class="buddy-body">
        <g class="buddy-leg buddy-leg-l"><rect x="15" y="42" width="3.6" height="9" rx="1.8" fill="#f1c7a3"/><ellipse cx="16.6" cy="51.5" rx="2.8" ry="1.6" fill="#08374f"/></g>
        <g class="buddy-leg buddy-leg-r"><rect x="21.4" y="42" width="3.6" height="9" rx="1.8" fill="#f1c7a3"/><ellipse cx="23.2" cy="51.5" rx="2.8" ry="1.6" fill="#08374f"/></g>
        <rect class="buddy-arm buddy-arm-l" x="9.6" y="28" width="3.4" height="11" rx="1.7" fill="#f1c7a3"/>
        <rect class="buddy-arm buddy-arm-r" x="27" y="28" width="3.4" height="11" rx="1.7" fill="#f1c7a3"/>
        <path d="M13 29 Q13 26.5 16 26.5 H24 Q27 26.5 27 29 V38 H13 Z" fill="#1fb6a8"/>
        <path d="M12.5 37 H27.5 L29.5 44 H10.5 Z" fill="#0c5a8a"/>
        <circle cx="20" cy="4" r="3.6" fill="#2b2220"/>
        <path d="M8.5 16 Q8.5 5 20 5 Q31.5 5 31.5 16 V24 Q31.5 26 29.5 26 H10.5 Q8.5 26 8.5 24 Z" fill="#2b2220"/>
        <circle cx="20" cy="16.5" r="9.5" fill="#f6d2b4"/>
        <path d="M10.5 14.5 Q11 7 20 7 Q29 7 29.5 14.5 Q25 11 20 11.5 Q15 11 10.5 14.5 Z" fill="#2b2220"/>
        <ellipse cx="16.5" cy="17.5" rx="1.1" ry="1.5" fill="#2b2220"/>
        <ellipse cx="23.5" cy="17.5" rx="1.1" ry="1.5" fill="#2b2220"/>
        <circle cx="14.4" cy="20.6" r="1.4" fill="#f4a3a3" opacity="0.7"/>
        <circle cx="25.6" cy="20.6" r="1.4" fill="#f4a3a3" opacity="0.7"/>
        <path d="M18.3 21.2 Q20 22.8 21.7 21.2" stroke="#2b2220" stroke-width="0.9" fill="none" stroke-linecap="round"/>
    </g>
</svg>`;

const timelines = [...document.querySelectorAll('.timeline')];
const walkers = timelines.map(timeline => {
    const walker = document.createElement('div');
    walker.className = 'timeline-walker';
    walker.setAttribute('aria-hidden', 'true');
    walker.innerHTML = buddySvg;
    timeline.prepend(walker);
    return walker;
});

// Her position follows how far the middle of the screen has moved through the timeline
const moveWalkers = () => {
    timelines.forEach((timeline, i) => {
        const rect = timeline.getBoundingClientRect();
        const travel = rect.height - walkers[i].offsetHeight;
        const progress = Math.min(Math.max((window.innerHeight / 2 - rect.top) / rect.height, 0), 1);
        walkers[i].style.transform = `translateY(${progress * travel}px)`;
    });
};

let walkFrame = null;
let walkStopTimer;
window.addEventListener('scroll', () => {
    walkers.forEach(walker => walker.classList.add('is-walking'));
    clearTimeout(walkStopTimer);
    walkStopTimer = setTimeout(() => walkers.forEach(walker => walker.classList.remove('is-walking')), 180);
    if (!walkFrame) {
        walkFrame = requestAnimationFrame(() => {
            moveWalkers();
            walkFrame = null;
        });
    }
}, { passive: true });
window.addEventListener('resize', moveWalkers);
moveWalkers();

const buddyPop = document.createElement('div');
buddyPop.className = 'buddy-pop';
buddyPop.setAttribute('aria-hidden', 'true');
buddyPop.innerHTML = `<span class="buddy-bubble"></span>${buddySvg}`;
document.body.appendChild(buddyPop);
const buddyBubble = buddyPop.querySelector('.buddy-bubble');

// What she says on each button; a data-buddy="..." attribute on a button overrides this
const buddyMessage = (el) => {
    if (el.dataset.buddy) return el.dataset.buddy;
    if (el.classList.contains('theme-toggle')) {
        return document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && systemDark.matches)
            ? 'Lights on?' : 'Lights off?';
    }
    if (el.classList.contains('gallery-prev')) return 'Go back!';
    if (el.classList.contains('gallery-next')) return 'Next one!';
    const text = el.textContent.toLowerCase();
    if (text.includes('view my work')) return "Come see what I've built!";
    if (text.includes('app store') || text.includes('google play')) return "It's live in the store!";
    if (text.includes('code')) return 'Peek at my code!';
    if (text.includes('figma')) return 'My designs!';
    if (text.includes('demo') || text.includes('snippets')) return 'Watch it in action!';
    if (text.includes('letter')) return 'Kind words from my team!';
    if (el.closest('.contact-row')) {
        const label = el.closest('.contact-row').querySelector('.contact-label').textContent.toLowerCase();
        if (label.includes('linkedin')) return "Let's connect!";
        if (label.includes('github')) return 'More code over here!';
    }
    return 'Take a look!';
};

let buddyPopTimer;
const showBuddy = (el, autoHide) => {
    const rect = el.getBoundingClientRect();
    buddyBubble.textContent = buddyMessage(el);
    // Near the top of the screen there's no room above, so she hangs below the button instead
    const below = rect.top < 110;
    buddyPop.classList.toggle('is-below', below);
    // Keep the speech bubble on screen near the edges
    const half = Math.max(buddyBubble.offsetWidth, 44) / 2 + 8;
    const x = Math.min(Math.max(rect.left + rect.width / 2, half), document.documentElement.clientWidth - half);
    buddyPop.style.left = `${x + window.scrollX}px`;
    buddyPop.style.top = `${(below ? rect.bottom : rect.top) + window.scrollY}px`;
    // Restart the pop animation when moving from one button to the next
    buddyPop.classList.remove('is-visible');
    void buddyPop.offsetWidth;
    buddyPop.classList.add('is-visible');
    clearTimeout(buddyPopTimer);
    if (autoHide) buddyPopTimer = setTimeout(hideBuddy, 2400);
};
const hideBuddy = () => {
    clearTimeout(buddyPopTimer);
    buddyPop.classList.remove('is-visible');
};

document.querySelectorAll('.btn, .gallery-btn, .theme-toggle, .project-links a, .contact-info a').forEach(el => {
    // Mouse: show while hovering. Touch: show for a moment after a tap. Keyboard: show while focused.
    el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') showBuddy(el, false);
    });
    el.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') hideBuddy();
    });
    el.addEventListener('click', () => showBuddy(el, true));
    el.addEventListener('focus', () => {
        if (el.matches(':focus-visible')) showBuddy(el, false);
    });
    el.addEventListener('blur', hideBuddy);
});
