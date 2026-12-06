(() => {
    const host = document.querySelector('#extensions_settings2, #extensions_settings');
    if (!host || document.getElementById('clg-trace-toggle')) return;
    const toggle = document.createElement('button');
    toggle.id = 'clg-trace-toggle';
    toggle.type = 'button';
    toggle.className = 'menu_button';
    toggle.style.width = 'auto';
    toggle.textContent = '开始键盘诊断';
    host.append(toggle);
    let start = 0;
    let rows = [];
    let events = [];
    let frame = 0;
    let lastState = '';
    let download;
    let url;
    const vv = window.visualViewport;
    const rect = el => el?.getBoundingClientRect();
    const round = n => Number.isFinite(n) ? Math.round(n * 10) / 10 : null;

    function sample() {
        const shell = rect(document.getElementById('sheld'));
        const chat = document.getElementById('chat');
        const input = rect(document.getElementById('send_form'));
        const toolbar = rect(document.getElementById('clg-toolbar'));
        const focus = document.activeElement;
        const row = [vv?.height, vv?.offsetTop, window.innerHeight, window.scrollY,
            shell?.top, shell?.height, chat?.scrollTop, input?.top, toolbar?.top].map(round);
        row.push(focus?.matches('#send_textarea') ? 'composer' :
            focus?.matches('textarea, [contenteditable="true"]') ? 'editor' : 'other',
            document.body.classList.contains('clg-keyboard-open'));
        const state = JSON.stringify(row);
        const elapsed = Math.round(performance.now() - start);
        if (state !== lastState || events.length) {
            rows.push([elapsed, events.join(','), ...row]);
            lastState = state;
            events = [];
        }
        if (elapsed >= 30000) finish();
        else frame = requestAnimationFrame(sample);
    }
    function mark(e) {
        events.push(e.type);
    }
    function listen(method) {
        for (const type of ['focusin', 'focusout', 'pointerdown'])
            document[method](type, mark, true);
        for (const type of ['resize','scroll'])
            vv?.[method](type, mark);
    }
    function finish() {
        cancelAnimationFrame(frame);
        listen('removeEventListener');
        start = 0;
        toggle.textContent = '重新开始键盘诊断';
        const columns = ['ms','events','visualHeight','offsetTop','innerHeight','windowScrollY',
            'sheldTop','sheldHeight','chatScrollTop','composerTop','toolbarTop','focus','keyboardClass'];
        const file = new Blob([JSON.stringify({columns,rows})], {type:'application/json'});
        url = URL.createObjectURL(file);
        download = document.createElement('a');
        download.href = url;
        download.download = 'clg-keyboard-trace.json';
        download.textContent = '导出键盘记录';
        host.append(download);
    }
    toggle.onclick = () => {
        if (start) { finish(); return; }
        if (url) URL.revokeObjectURL(url);
        download?.remove();
        rows = [];
        events = ['start'];
        lastState = '';
        start = performance.now();
        toggle.textContent = '结束键盘诊断';
        listen('addEventListener');
        sample();
    };
})();
