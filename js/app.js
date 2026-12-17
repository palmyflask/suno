// Suno Studio - real generated instrumental preview.
// Composes a seeded melody, chords, bass and drums from title+prompt+lyrics+style,
// renders a 12-second WAV with OfflineAudioContext, and saves songs to localStorage.
// Honest label: this is a generated instrumental preview. Real AI singing
// needs a music API connected through Cloudflare (see cloudflare/worker.js).
(function () {
  'use strict';
  var menu = document.querySelector('.menu');
  var links = document.querySelector('.links');
  if (menu && links) menu.addEventListener('click', function () { links.classList.toggle('open'); });

  var DURATION = 12;
  var SAMPLE_RATE = 44100;
  var STYLES = {
    'Texas country': { bpm: 96, root: 55, scale: [0, 2, 4, 7, 9], wave: 'triangle',
      progressions: [[[0,4],[7,4],[9,3],[5,4]], [[0,4],[5,4],[7,4],[5,4]]] },
    'Red dirt': { bpm: 92, root: 50, scale: [0, 2, 4, 7, 9], wave: 'triangle',
      progressions: [[[0,4],[5,4],[9,3],[7,4]], [[0,4],[9,3],[5,4],[7,4]]] },
    '808 trap': { bpm: 140, root: 45, scale: [0, 3, 5, 7, 10], wave: 'sine',
      progressions: [[[0,3],[8,4],[3,4],[10,4]], [[0,3],[10,4],[8,4],[7,3]]] },
    'Pop': { bpm: 112, root: 48, scale: [0, 2, 4, 7, 9], wave: 'sawtooth',
      progressions: [[[0,4],[7,4],[9,3],[5,4]], [[9,3],[5,4],[0,4],[7,4]]] },
    'Rock': { bpm: 124, root: 52, scale: [0, 3, 5, 7, 10], wave: 'square',
      progressions: [[[0,3],[10,4],[8,4],[10,4]], [[0,3],[3,4],[10,4],[8,4]]] },
    'Worship': { bpm: 76, root: 57, scale: [0, 2, 4, 7, 9], wave: 'sine',
      progressions: [[[0,4],[7,4],[9,3],[5,4]], [[5,4],[0,4],[7,4],[9,3]]] }
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function hashString(text) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function midiToFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  function loadSongs() {
    try { return JSON.parse(localStorage.getItem('sunoSongs') || '[]'); }
    catch (e) { return []; }
  }
  function saveSong(song) {
    var all = loadSongs();
    all.unshift(song);
    localStorage.setItem('sunoSongs', JSON.stringify(all.slice(0, 50)));
  }

  function compose(song) {
    var style = STYLES[song.style] || STYLES['Texas country'];
    var seed = hashString(song.title + '|' + song.prompt + '|' + song.lyrics + '|' + song.style);
    var rand = mulberry32(seed);
    var progression = style.progressions[Math.floor(rand() * style.progressions.length)];
    var beat = 60 / style.bpm;
    var bar = beat * 4;
    var bars = Math.ceil(DURATION / bar);
    var melody = [];
    var degree = 4 + Math.floor(rand() * 3);
    var stepsPerBar = 8;
    for (var b = 0; b < bars; b++) {
      for (var s = 0; s < stepsPerBar; s++) {
        var time = b * bar + s * (beat / 2);
        if (time >= DURATION - 0.25) break;
        if (rand() < 0.12 && s !== 0) continue;
        degree += Math.floor(rand() * 5) - 2;
        if (degree < 0) degree = 0;
        if (degree > 9) degree = 9;
        var octave = Math.floor(degree / style.scale.length);
        var note = style.root + 12 + style.scale[degree % style.scale.length] + octave * 12;
        melody.push({ time: time, midi: note, length: beat * (rand() < 0.25 ? 0.95 : 0.45),
          velocity: 0.16 + rand() * 0.12 });
      }
    }
    return { seed: seed, style: style, progression: progression, beat: beat, bar: bar,
      bars: bars, melody: melody };
  }

  function tone(ctx, destination, freq, time, length, type, gainValue) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(gainValue, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(gain).connect(destination);
    osc.start(time);
    osc.stop(time + length + 0.05);
  }
  function noise(ctx, destination, time, length, filterType, freq, gainValue) {
    var buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    var source = ctx.createBufferSource();
    source.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    source.connect(filter).connect(gain).connect(destination);
    source.start(time);
  }
  function kick(ctx, destination, time) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.18);
    gain.gain.setValueAtTime(0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    osc.connect(gain).connect(destination);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  function renderSong(song) {
    var plan = compose(song);
    var style = plan.style;
    var ctx = new OfflineAudioContext(2, SAMPLE_RATE * DURATION, SAMPLE_RATE);
    var master = ctx.createGain();
    master.gain.value = 0.85;
    var compressor = ctx.createDynamicsCompressor();
    master.connect(compressor).connect(ctx.destination);
    var delay = ctx.createDelay(1);
    delay.delayTime.value = plan.beat * 0.75;
    var feedback = ctx.createGain(); feedback.gain.value = 0.22;
    var wet = ctx.createGain(); wet.gain.value = 0.14;
    delay.connect(feedback).connect(delay);
    delay.connect(wet).connect(master);

    for (var b = 0; b < plan.bars; b++) {
      var barTime = b * plan.bar;
      if (barTime >= DURATION) break;
      var chord = plan.progression[b % plan.progression.length];
      var chordRoot = style.root + chord[0];
      var chordNotes = [chordRoot, chordRoot + chord[1], chordRoot + 7, chordRoot + 12];
      chordNotes.forEach(function (midi) {
        tone(ctx, master, midiToFreq(midi), barTime, Math.min(plan.bar, DURATION - barTime),
          'triangle', 0.045);
      });
      for (var beatIndex = 0; beatIndex < 4; beatIndex++) {
        var t = barTime + beatIndex * plan.beat;
        if (t >= DURATION) break;
        if (beatIndex === 0 || beatIndex === 2 || song.style === '808 trap') {
          tone(ctx, master, midiToFreq(chordRoot - 12), t, plan.beat * 0.9, 'sine', 0.22);
          kick(ctx, master, t);
        }
        if (beatIndex === 1 || beatIndex === 3) noise(ctx, master, t, 0.16, 'bandpass', 1800, 0.16);
        noise(ctx, master, t, 0.04, 'highpass', 7000, 0.05);
        noise(ctx, master, t + plan.beat / 2, 0.03, 'highpass', 8000, 0.035);
      }
    }
    plan.melody.forEach(function (note) {
      tone(ctx, master, midiToFreq(note.midi), note.time, note.length, style.wave, note.velocity);
      tone(ctx, delay, midiToFreq(note.midi), note.time, note.length, style.wave, note.velocity * 0.7);
    });
    return ctx.startRendering().then(function (buffer) {
      return { buffer: buffer, plan: plan, wav: encodeWav(buffer) };
    });
  }

  function encodeWav(buffer) {
    var channels = Math.min(2, buffer.numberOfChannels);
    var length = buffer.length * channels * 2 + 44;
    var arrayBuffer = new ArrayBuffer(length);
    var view = new DataView(arrayBuffer);
    function writeString(offset, text) {
      for (var i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    }
    writeString(0, 'RIFF'); view.setUint32(4, length - 8, true);
    writeString(8, 'WAVE'); writeString(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, channels, true); view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true);
    writeString(36, 'data'); view.setUint32(40, length - 44, true);
    var channelData = [];
    for (var c = 0; c < channels; c++) channelData.push(buffer.getChannelData(c));
    var offset = 44;
    for (var i = 0; i < buffer.length; i++) {
      for (var ch = 0; ch < channels; ch++) {
        var sample = Math.max(-1, Math.min(1, channelData[ch][i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
        offset += 2;
      }
    }
    return new Blob([arrayBuffer], { type: 'audio/wav' });
  }
  function fileName(title) {
    return (String(title || 'suno-song').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'suno-song') + '.wav';
  }
  function playerHtml(song, url, plan) {
    return '<h2>' + escapeHtml(song.title) + '</h2>' +
      '<p>' + escapeHtml(song.style) + ' - generated instrumental preview (12-second WAV, ' +
      plan.style.bpm + ' BPM, seed ' + plan.seed.toString(16) + '). ' +
      'Real AI singing needs a music API via Cloudflare.</p>' +
      '<audio controls src="' + url + '"></audio>' +
      '<p><button class="btn" type="button" data-play>Play</button> ' +
      '<a class="btn ghost" href="' + url + '" download="' + fileName(song.title) + '">Download WAV</a></p>';
  }
  function wirePlayer(container) {
    var button = container.querySelector('[data-play]');
    var audio = container.querySelector('audio');
    if (button && audio) button.addEventListener('click', function () { audio.play(); });
  }

  var form = document.getElementById('create-form');
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var song = {
        title: document.getElementById('title').value.trim() || 'Untitled song',
        prompt: document.getElementById('prompt').value.trim(),
        lyrics: document.getElementById('lyrics').value.trim(),
        style: document.getElementById('style').value,
        createdAt: new Date().toISOString(), durationSeconds: DURATION
      };
      var result = document.getElementById('result');
      var submit = form.querySelector('button[type="submit"]');
      if (submit) { submit.disabled = true; submit.textContent = 'Rendering 12-second WAV...'; }
      result.innerHTML = '<p>Composing melody and chords and rendering your WAV...</p>';
      renderSong(song).then(function (rendered) {
        song.seed = rendered.plan.seed;
        saveSong(song);
        var url = URL.createObjectURL(rendered.wav);
        result.innerHTML = playerHtml(song, url, rendered.plan) +
          '<p>Saved to your library on this device.</p>';
        wirePlayer(result);
        var audio = result.querySelector('audio');
        if (audio) audio.play().catch(function () {});
      }).catch(function (error) {
        result.innerHTML = '<p>Could not render audio in this browser: ' +
          escapeHtml(error && error.message ? error.message : error) + '</p>';
      }).then(function () {
        if (submit) { submit.disabled = false; submit.textContent = 'Generate preview'; }
      });
    });
  }

  var library = document.getElementById('library');
  if (library) {
    var songs = loadSongs();
    if (!songs.length) {
      library.innerHTML = '<article class="card"><h2>No songs yet</h2>' +
        '<p>Create your first song.</p></article>';
    } else {
      library.innerHTML = songs.map(function (song, index) {
        return '<article class="card"><h2>' + escapeHtml(song.title) + '</h2>' +
          '<p>' + escapeHtml(song.style) + '</p><p>' + escapeHtml(song.prompt || '') + '</p>' +
          '<div data-player></div>' +
          '<p><button class="btn" type="button" data-render="' + index + '">Play</button></p></article>';
      }).join('');
      library.addEventListener('click', function (event) {
        var button = event.target.closest('[data-render]');
        if (!button) return;
        var song = songs[Number(button.getAttribute('data-render'))];
        var holder = button.closest('.card').querySelector('[data-player]');
        button.disabled = true; button.textContent = 'Rendering WAV...';
        renderSong(song).then(function (rendered) {
          var url = URL.createObjectURL(rendered.wav);
          holder.innerHTML = playerHtml(song, url, rendered.plan);
          wirePlayer(holder);
          var audio = holder.querySelector('audio');
          if (audio) audio.play().catch(function () {});
          button.textContent = 'Play again';
        }).catch(function (error) {
          holder.innerHTML = '<p>Could not render: ' +
            escapeHtml(error && error.message ? error.message : error) + '</p>';
          button.textContent = 'Play';
        }).then(function () { button.disabled = false; });
      });
    }
  }
})();
