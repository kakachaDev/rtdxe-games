export class TutorialScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Tutorial' });
  }

  create() {
    const i18n = this.registry.get('i18n');
    const steps = [
      i18n.t('tutorial.step1'),
      i18n.t('tutorial.step2'),
      i18n.t('tutorial.step3'),
    ];

    // Wire HTML UI tutorial controls
    let currentStep = 0;

    const show = (id) => document.getElementById(id)?.classList.remove('hidden');
    const hide = (id) => document.getElementById(id)?.classList.add('hidden');

    const renderStep = () => {
      document.getElementById('tut-step-text').textContent = steps[currentStep];
      document.getElementById('btn-tut-next').textContent =
        currentStep < steps.length - 1 ? i18n.t('tutorial.next') : i18n.t('tutorial.start');

      const dots = document.getElementById('tut-dots');
      dots.innerHTML = '';
      steps.forEach((_, idx) => {
        const d = document.createElement('div');
        d.className = 'step-dot' + (idx === currentStep ? ' active' : '');
        dots.appendChild(d);
      });
    };

    const done = () => {
      hide('screen-tutorial');
      this.scene.start('Game');
    };

    document.getElementById('btn-tut-next').onclick = () => {
      if (currentStep < steps.length - 1) { currentStep++; renderStep(); }
      else done();
    };
    document.getElementById('btn-tut-skip').onclick = done;

    document.getElementById('tut-title').textContent = i18n.t('tutorial.title');
    renderStep();
    hide('screen-menu');
    show('screen-tutorial');
  }
}
