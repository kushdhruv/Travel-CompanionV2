document.addEventListener('DOMContentLoaded', () => {
  // --- Slides Navigation logic ---
  let activeSlideIndex = 0;
  const slides = document.querySelectorAll('.slide-section');
  const totalSlides = slides.length;

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const indicator = document.getElementById('slide-indicator-text');

  const btnSlidesMode = document.getElementById('btn-mode-slides');
  const btnScrollMode = document.getElementById('btn-mode-scroll');
  const body = document.body;

  // Toggle Presentation Modes
  btnSlidesMode.addEventListener('click', () => {
    body.classList.remove('scroll-mode');
    btnSlidesMode.classList.add('active');
    btnScrollMode.classList.remove('active');
    goToSlide(activeSlideIndex);
  });

  btnScrollMode.addEventListener('click', () => {
    body.classList.add('scroll-mode');
    btnScrollMode.classList.add('active');
    btnSlidesMode.classList.remove('active');
    
    // Clear inline absolute active attributes to avoid layout issues in scroll mode
    slides.forEach(slide => {
      slide.style.transform = '';
      slide.style.opacity = '';
    });
  });

  function updateController() {
    indicator.textContent = `Slide ${activeSlideIndex + 1} of ${totalSlides}`;
    btnPrev.disabled = activeSlideIndex === 0;
    btnNext.disabled = activeSlideIndex === totalSlides - 1;
    
    // Grey out buttons if disabled
    btnPrev.style.opacity = activeSlideIndex === 0 ? '0.4' : '1';
    btnNext.style.opacity = activeSlideIndex === totalSlides - 1 ? '0.4' : '1';
  }

  function goToSlide(index) {
    if (body.classList.contains('scroll-mode')) return;
    
    slides[activeSlideIndex].classList.remove('active');
    activeSlideIndex = index;
    slides[activeSlideIndex].classList.add('active');
    updateController();
  }

  btnPrev.addEventListener('click', () => {
    if (activeSlideIndex > 0) goToSlide(activeSlideIndex - 1);
  });

  btnNext.addEventListener('click', () => {
    if (activeSlideIndex < totalSlides - 1) goToSlide(activeSlideIndex + 1);
  });

  // Handle Keyboard Left/Right arrow keys for slide navigation
  document.addEventListener('keydown', (e) => {
    if (body.classList.contains('scroll-mode')) return;
    if (e.key === 'ArrowLeft') {
      if (activeSlideIndex > 0) goToSlide(activeSlideIndex - 1);
    } else if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      if (activeSlideIndex < totalSlides - 1) goToSlide(activeSlideIndex + 1);
    }
  });

  updateController();

  // --- Scroll Spy Observer for Scroll Mode ---
  const navLinks = document.querySelectorAll('.nav-link');
  const observerOptions = {
    root: null,
    rootMargin: '-30% 0px -50% 0px',
    threshold: 0
  };

  const observer = new IntersectionObserver((entries) => {
    if (!body.classList.contains('scroll-mode')) return;
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        const targetHref = `#${id}`;

        navLinks.forEach(link => {
          if (link.getAttribute('href') === targetHref) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    });
  }, observerOptions);

  slides.forEach(slide => observer.observe(slide));

  // --- Interactive JSON Storage Explorer ---
  const schemas = {
    groups: [
      { name: "group_id", type: "string", desc: "Unique Telegram chat/group identifier (e.g. telegram:-1004348347570)." },
      { name: "group_title", type: "string", desc: "The friendly display title of the Telegram group chat." },
      { name: "active_trip_id", type: "string", desc: "Pointer ID referencing the currently selected/active trip object in trips." },
      { name: "trip_ids", type: "array [string]", desc: "List of all historical and active trip IDs registered in this group." },
      { name: "authorized_admins", type: "array [string]", desc: "Telegram user IDs allowed to perform administrative/destructive writes." },
      { name: "delivery", type: "object", desc: "Target channel configuration containing {'channel': 'telegram', 'to': chat_id}." },
      { name: "routine_preferences", type: "object", desc: "Morning briefing / Evening checkin schedules (enabled state, local target times)." },
      { name: "packing_list", type: "object", desc: "Contains items array mapped to user IDs who claimed them." },
      { name: "taste_profile", type: "object", desc: "Aggregated group taste data: dining_preferences, custom_food_findings, group_travel_dna scores, and dietary_notes (e.g. 'Two vegetarian travelers')." },
      { name: "profile_variables", type: "object", desc: "Vibe profile metadata containing group_persona, group_vibe (size, style, social energy confidence scores), and memory_events list." },
      { name: "profile_variables.user_personas", type: "object (keyed by user_id)", desc: "Deep user-level profile cache including first_name, demographics (age), health_constraints (allergies), food_habit_variables (alcohol preferences), travel_dna scores, and behavioral regret logs." },
      { name: "payment_preferences", type: "object", desc: "Maps traveler user IDs to UPI handles, Venmo, or PayPal addresses." },
      { name: "is_registered", type: "number (0|1)", desc: "Boolean flag showing if the group is successfully onboarded in the gateway registry." },
      { name: "trips", type: "object (keyed by trip_id)", desc: "Complete trips dictionary. Each trip contains: trip_id, trip_name, status (planning/active/completed), timezone (e.g. Asia/Kolkata), trip_window (start_date, end_date), destinations array, participants list, day-by-day itinerary array, current_trip_state (fatigue metrics), expenses ledger, tickets list, and photo_gallery." },
      { name: "schema_version", type: "number", desc: "Version tracking number for data migrations." },
      { name: "created_at / updated_at", type: "string (ISO)", desc: "Timestamps tracking record creation and latest modifications." }
    ],
    users: [
      { name: "user_id", type: "string", desc: "Unique identifier for the Telegram user (e.g. telegram_1363082295)." },
      { name: "first_name", type: "string", desc: "First name of the user cached from active chat context." },
      { name: "travel_dna", type: "object", desc: "Durable travel styles (e.g. {'archetype': 'explorer', 'budget_ninja': 0.85, 'confidence': 0.9})." },
      { name: "preferences", type: "object", desc: "User constraints including pacing limits (relaxed/packed), dietary vetoes, and budget thresholds." },
      { name: "profile_variables", type: "object", desc: "Demographic factors, regret logs, and memory events compiled over time." }
    ],
    routines: [
      { name: "id", type: "string", desc: "Unique identifier for the scheduled job (e.g. cron_48c7b695-ab3c-4e00)." },
      { name: "name", type: "string", desc: "Friendly name describing the scheduled routine (e.g. Travel Reminder: flight)." },
      { name: "schedule", type: "object", desc: "Timing parameter mapping schedule type ('at' or 'cron') and values/timestamps." },
      { name: "delivery", type: "object", desc: "Delivery destination rules mapping target channel ('telegram'), mode, and chat/user ID." },
      { name: "payload", type: "object", desc: "The scheduled event payload containing payload kind ('systemEvent') and the text string." }
    ]
  };

  window.selectSchemaTable = function(tableName) {
    document.querySelectorAll('.schema-nav-item').forEach(item => {
      if (item.getAttribute('onclick').includes(tableName)) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    document.getElementById('schema-viewer-title').textContent = `File Schema: data/${tableName === 'routines' ? 'scheduler/routine_registry.json' : tableName + '/telegram_[id].json'}`;
    
    const tbody = document.getElementById('schema-tbody');
    tbody.innerHTML = '';

    schemas[tableName].forEach(field => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="field-name">${field.name}</td>
        <td class="field-type">${field.type}</td>
        <td class="field-desc">${field.desc}</td>
      `;
      tbody.appendChild(tr);
    });
  };

  selectSchemaTable('groups');

  // --- Interactive Commands Explorer ---
  const commandsList = [
    { name: "/start", params: "", cat: "setup", desc: "Bootstraps the group workspace, registers users, and outputs the deterministic, welcoming onboard intro card.", flow: "load_current_chat_context(scope: 'summary') -> get_start_intro() -> save_current_chat_update() [if new group]" },
    { name: "/newtrip", params: "<name>", cat: "setup", desc: "Initializes a fresh trip directory object in the group and marks it active.", flow: "load_current_chat_context(scope: 'summary') -> Create trip object -> save_current_chat_update(patch: { group, trip })" },
    { name: "/starttrip", params: "", cat: "setup", desc: "Launches the active trip planning window. Adjusts active status to 'active' and maps timezone parameters.", flow: "load_current_chat_context(scope: 'itinerary') -> UPDATE trip status -> save_current_chat_update()" },
    { name: "/finishtrip", params: "", cat: "setup", desc: "Archives the active trip. Summarizes logs and prompts participants to catalog itinerary regrets.", flow: "load_current_chat_context(scope: 'itinerary') -> UPDATE trip status to 'completed' -> save_current_chat_update()" },
    { name: "/switchtrip", params: "<trip_id>", cat: "setup", desc: "Switches the active planning session pointer to a previously archived trip.", flow: "load_current_chat_context(scope: 'summary') -> UPDATE active_trip_id -> save_current_chat_update()" },
    { name: "/deletetrip", params: "<trip_id>", cat: "setup", desc: "Deletes a trip's data and cancels all active routines mapped to it (Admin only).", flow: "load_current_chat_context(scope: 'summary') -> DELETE trip from group -> save_current_chat_update()" },
    { name: "/trips", params: "", cat: "setup", desc: "Renders a clean list of all logged trips (active, planning, archived) for the group.", flow: "load_current_chat_context(scope: 'summary') -> Reads trip lists -> Renders text overview card" },
    { name: "/settimezone", params: "<tz>", cat: "setup", desc: "Overwrites the active destination timezone (e.g. Asia/Kolkata) to synchronize routines.", flow: "load_current_chat_context(scope: 'itinerary') -> UPDATE trip timezone -> save_current_chat_update()" },
    { name: "/itinerary", params: "", cat: "itinerary", desc: "Displays a detailed, formatted day-by-day stops and activities itinerary block.", flow: "load_current_chat_context(scope: 'itinerary') -> Reads stops list -> Renders markdown visual list" },
    { name: "/addstop", params: "<name> <time> [date]", cat: "itinerary", desc: "Appends a new stop or landmark to the active itinerary, sorting elements chronologically.", flow: "load_current_chat_context(scope: 'itinerary') -> Push stop -> Sort itinerary -> save_current_chat_update()" },
    { name: "/addexpense", params: "<amount> <currency> <desc> @payer", cat: "budget", desc: "Logs an expense. Calls Frankfurter API for dynamic FX conversions and appends it to the ledger.", flow: "load_current_chat_context(scope: 'expenses') -> convert_currency() -> save_current_chat_update(patch: { expenses })" },
    { name: "/balances", params: "", cat: "budget", desc: "Triggers the debt minimizer algorithm to calculate net splits and suggest simplified transaction routes.", flow: "load_current_chat_context(scope: 'expenses') -> Runs minimizer -> Renders balance sheet" },
    { name: "/settle", params: "@user", cat: "budget", desc: "Clears all debts between the sender and the target traveler in the active ledger.", flow: "load_current_chat_context(scope: 'expenses') -> Removes matched split debts -> save_current_chat_update()" },
    { name: "/budget", params: "", cat: "budget", desc: "Displays overall trip budget parameters, total spends, and remaining balances.", flow: "load_current_chat_context(scope: 'expenses') -> Sums ledger values -> Renders progress card" },
    { name: "/leaderboard", params: "", cat: "budget", desc: "Ranks travelers from highest to lowest spenders, suggesting who should pay next to reduce debt nodes.", flow: "load_current_chat_context(scope: 'expenses') -> Sorts spends per user -> Renders leaderboard rank" },
    { name: "/remind", params: "<time> [date] <msg>", cat: "routines", desc: "Schedules a flight or checklist alarm. Registers the task on OpenClaw's cron manager.", flow: "load_current_chat_context(scope: 'itinerary') -> cron.add(payload: { kind: 'systemEvent', text }) -> save_current_chat_update()" },
    { name: "/reminders", params: "", cat: "routines", desc: "Lists all upcoming scheduled alarms and routine checks active for this trip.", flow: "load_current_chat_context(scope: 'itinerary') -> cron.list() -> Filter active reminders -> Renders list" },
    { name: "/rmreminder", params: "<reminder_id>", cat: "routines", desc: "Cancels an upcoming alarm and deletes it from the gateway task manager.", flow: "load_current_chat_context(scope: 'itinerary') -> cron.remove(id) -> save_current_chat_update()" },
    { name: "/safety", params: "", cat: "intelligence", desc: "Checks emergency numbers and local safety alerts for the destination city.", flow: "load_current_chat_context(scope: 'itinerary') -> Reads safety cache from public cities JSON -> Renders card" },
    { name: "/scams", params: "", cat: "intelligence", desc: "Fetches tourist traps and street scam alerts scraped from vlog transcripts.", flow: "load_current_chat_context(scope: 'itinerary') -> Reads safety cache -> Renders common scam lists" },
    { name: "/commute", params: "", cat: "intelligence", desc: "Displays regional transit guides, local fare rates, and ride-hailing app tips.", flow: "load_current_chat_context(scope: 'itinerary') -> Reads transit cache -> Renders commute cards" },
    { name: "/herenow", params: "<duration>", cat: "intelligence", desc: "Triggers a spontaneous walk itinerary based on nearby landmarks and dining caches.", flow: "load_current_chat_context(scope: 'itinerary') -> lookup_public_city() -> Renders spontanous stop guide" },
    { name: "/poll", params: "<question> | <opt1> | <opt2> [...<opt10>]", cat: "intelligence", desc: "Launches a native Telegram multiple-choice poll or fallback text-based poll to build group consensus.", flow: "send_telegram_poll(chat_id, question, options) -> Renders native poll or fallback poll list" },
    { name: "/trivia", params: "", cat: "intelligence", desc: "Triggers a competitive travel trivia question for the group to answer.", flow: "Loads local trivia bank -> Posts quiz question to the group" },
    { name: "/postcard", params: "", cat: "intelligence", desc: "Generates a summarized digital postcard of current trip memories and photos.", flow: "load_current_chat_context(scope: 'summary') -> Distills memory events -> Formats postcard card" }
  ];

  window.filterCommands = function(category) {
    const tabs = document.querySelectorAll('.cmd-tab-btn');
    tabs.forEach(tab => {
      if (tab.getAttribute('onclick').includes(category)) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    const grid = document.getElementById('cmd-grid');
    grid.innerHTML = '';

    const filtered = category === 'all' ? commandsList : commandsList.filter(c => c.cat === category);

    filtered.forEach(cmd => {
      const card = document.createElement('div');
      card.className = 'cmd-mini-card';
      card.addEventListener('click', () => showCmdModal(cmd));
      card.innerHTML = `
        <div class="cmd-mini-name">${cmd.name}</div>
        <div class="cmd-mini-params">${cmd.params || '[no arguments]'}</div>
        <div class="cmd-mini-desc">${cmd.desc}</div>
      `;
      grid.appendChild(card);
    });
  };

  function showCmdModal(cmd) {
    document.getElementById('modal-name').textContent = cmd.name;
    document.getElementById('modal-params').textContent = cmd.params ? `${cmd.name} ${cmd.params}` : `${cmd.name}`;
    document.getElementById('modal-desc').textContent = cmd.desc;
    document.getElementById('modal-code').textContent = cmd.flow;
    
    document.getElementById('cmd-modal').classList.add('active');
  }

  window.closeCmdModal = function() {
    document.getElementById('cmd-modal').classList.remove('active');
  };

  document.getElementById('cmd-modal').addEventListener('click', function(e) {
    if (e.target === this) {
      closeCmdModal();
    }
  });

  filterCommands('all');

  // --- Simulator (Slide 6) ---
  const btnFireAlarmSlides = document.getElementById('btn-fire-alarm-slides');
  const chatMessagesSlides = document.getElementById('chat-messages-slides');
  const audioStatusSlides = document.getElementById('audio-status-slides');

  let isPlaying = false;
  let speechInstance = null;

  btnFireAlarmSlides.addEventListener('click', () => {
    if (isPlaying) {
      if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
      }
      resetAudioPlayer();
      return;
    }

    btnFireAlarmSlides.disabled = true;
    btnFireAlarmSlides.textContent = 'Triggering...';
    audioStatusSlides.innerHTML = '⚙️ <strong>Alarm scheduled. Simulating gateway trigger...</strong>';

    setTimeout(() => {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newBotMsg = document.createElement('div');
      newBotMsg.className = 'msg bot-msg';
      newBotMsg.innerHTML = `
        <span class="msg-sender">Travel Companion ✈️</span>
        <p class="msg-content">
          ⏰ <strong>Travel Companion Alert!</strong><br>
          Your scheduled reminder is due:<br>
          • <strong>Event</strong>: flight from Goa to Delhi<br>
          • <strong>Scheduled Time</strong>: 14:30 (IST)<br>
          <span style="color: #f43f5e; font-weight: 500;">⚠️ Traffic alert: Heavy congestion on NH-66. Travel time is now 1h 45m. Suggest departing 30 minutes earlier!</span>
        </p>
        <div class="voice-message-player">
          <div class="play-button" id="btn-play-voice-slides">▶</div>
          <div class="waveform">
            ${Array.from({ length: 20 }).map((_, i) => `<div class="wave-bar" style="height: ${Math.floor(Math.random() * 80) + 20}%;"></div>`).join('')}
          </div>
          <span style="font-size: 11px; color: var(--text-secondary);">Voice Note (0:12)</span>
        </div>
        <span class="msg-time">${timeStr}</span>
      `;
      chatMessagesSlides.appendChild(newBotMsg);
      chatMessagesSlides.scrollTop = chatMessagesSlides.scrollHeight;

      btnFireAlarmSlides.disabled = false;
      btnFireAlarmSlides.textContent = 'Fire Alarm';

      const playVoiceBtn = newBotMsg.querySelector('#btn-play-voice-slides');
      const waveBars = newBotMsg.querySelectorAll('.wave-bar');

      playVoiceBtn.addEventListener('click', () => {
        if (isPlaying) {
          speechSynthesis.cancel();
          resetAudioPlayer();
        } else {
          playSpeech();
        }
      });

      function playSpeech() {
        isPlaying = true;
        playVoiceBtn.textContent = '■';
        playVoiceBtn.style.background = '#f43f5e';
        audioStatusSlides.innerHTML = '🔊 <strong>Streaming India Neural TTS announcement...</strong>';

        let waveInterval = setInterval(() => {
          if (!isPlaying) {
            clearInterval(waveInterval);
            return;
          }
          waveBars.forEach(bar => {
            bar.style.height = `${Math.floor(Math.random() * 80) + 20}%`;
            bar.classList.add('active');
          });
        }, 80);

        const speechText = "Attention please. This is a reminder for your upcoming event: flight from Goa to Delhi. Traffic alert: Heavy congestion on NH-66. Suggest departing 30 minutes earlier.";
        speechInstance = new SpeechSynthesisUtterance(speechText);
        
        const voices = speechSynthesis.getVoices();
        const inVoice = voices.find(v => v.lang.includes('en-IN') || v.name.includes('India') || v.name.includes('Heera'));
        if (inVoice) {
          speechInstance.voice = inVoice;
        }

        speechInstance.onend = () => {
          clearInterval(waveInterval);
          resetAudioPlayer();
        };

        speechInstance.onerror = () => {
          clearInterval(waveInterval);
          resetAudioPlayer();
        };

        speechSynthesis.speak(speechInstance);
      }

      function resetAudioPlayer() {
        isPlaying = false;
        playVoiceBtn.textContent = '▶';
        playVoiceBtn.style.background = 'var(--accent-cyan)';
        audioStatusSlides.innerHTML = '✅ <strong>Playback complete.</strong>';
        waveBars.forEach(bar => {
          bar.classList.remove('active');
          bar.style.height = '40%';
        });
      }

      playSpeech();

    }, 1200);
  });

  if (typeof speechSynthesis !== 'undefined' && speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = () => {
      speechSynthesis.getVoices();
    };
  }
});
