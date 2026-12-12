// Keeps the small illustrated page in step with the list beside it.
// Without JavaScript the illustration simply shows the finished state.
export function initProcess() {
  const stage = document.querySelector('.stage');
  const steps = [...document.querySelectorAll('.steps li')];
  if (!stage || !steps.length || !('IntersectionObserver' in window)) return;

  const show = (index) => {
    stage.dataset.stage = String(index + 1);
    steps.forEach((step, i) => step.classList.toggle('active', i === index));
  };

  // The active step is the one crossing a line in the lower middle of the screen.
  const observer = new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) show(steps.indexOf(entry.target));
    }),
    { rootMargin: '-64% 0px -35% 0px' },
  );
  steps.forEach((step) => observer.observe(step));
  show(0);
}
