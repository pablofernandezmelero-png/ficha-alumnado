// Writing Lab · técnicas de expresión escrita (común a todas las sesiones)
// Las prácticas son de elección u ordenación con corrección inmediata; la producción escrita de cada sesión se entrega en su tarea "Writing Lab".
window.OH_WRITING_LAB = {
  intro: "Good writers use simple tricks again and again. Learn one technique at a time: read the idea, look at the example, then practise. Techniques marked <b>Story</b> help you tell a story that people want to read.",
  groups: [
    { name: "Before you write", ids: ["reader", "bluf"] },
    { name: "Storytelling", ids: ["hook", "scr", "hero", "show", "bab"] },
    { name: "Clear and connected", ids: ["plain", "linkers"] },
    { name: "Before you send", ids: ["edit"] }
  ],
  techniques: {
    reader: {
      title: "Know your reader", icon: "🎯",
      idea: "Before you write, answer three questions: <b>Who</b> will read this? <b>What</b> do they need to know? <b>What</b> must they do next?",
      steps: ["A user is not a technician: use everyday words.", "A manager is busy: give the main point and the time.", "A colleague in IT can read technical words."],
      bad: "The DHCP lease failed, so your NIC has an APIPA address.",
      good: "Your computer can’t connect to the network at the moment. Please restart it. If that doesn’t work, call me on 2045.",
      practice: { type: "choose", q: "You are writing to Sara, a <b>non-technical</b> manager. Which first sentence is best?",
        options: [
          { t: "The SMTP relay is rejecting outbound traffic.", fb: "Sara doesn’t know these words. Think about your reader." },
          { t: "Emails from the office can’t leave the building right now. We expect a fix by 11 am.", fb: "Yes! Everyday words, the impact and a time.", ok: true },
          { t: "Hi Sara, I hope you are well and having a nice week.", fb: "Friendly, but Sara still doesn’t know the problem. Give the main point first." } ] } },
    bluf: {
      title: "Most important first", icon: "⬆️",
      idea: "Put the <b>most important information in the first sentence</b>. Busy people often read only the first line.",
      steps: ["Sentence 1: the main point (the problem or the answer).", "Sentence 2: what the reader can do now.", "Sentence 3: the next step and when."],
      bad: "Yesterday we did some tests and we looked at the logs, and after a long time we found that the printer on floor 2 is broken.",
      good: "The printer on floor 2 is broken. Please use the printer on floor 1 today. A new one arrives on Friday.",
      practice: { type: "choose", q: "Which sentence should go <b>first</b> in a message to all staff?",
        options: [
          { t: "Our team worked very hard all night on the servers.", fb: "This is about you, not the reader. Start with what they need." },
          { t: "As you know, technology is very important for our company.", fb: "This tells the reader nothing new." },
          { t: "The Wi-Fi in the library is not working today.", fb: "Correct. The main point first.", ok: true } ] } },
    hook: {
      title: "Hook the reader", icon: "🪝", story: true,
      idea: "The first line of a story is the <b>hook</b>. It makes people want to read more. Start with a <b>time</b>, a <b>number</b>, a <b>question</b> or a <b>short moment</b>.",
      steps: ["A time: “At 8:58 am, my phone rang.”", "A number: “Twenty people. One printer. Zero paper.”", "A question: “Have you ever lost a whole report?”"],
      bad: "In this blog post I am going to write about my first day at work.",
      good: "At 8:58 am, before I sat down, my first ticket arrived: “My computer is dead!!”",
      practice: { type: "choose", q: "Which is the best hook for a blog post about a difficult repair?",
        options: [
          { t: "This text is about a repair that I did.", fb: "Correct English, but boring. Why should anyone continue?" },
          { t: "Three hours, two screwdrivers and one tiny loose cable.", fb: "Great hook! Numbers and a surprise.", ok: true },
          { t: "Repairs are an important part of IT support.", fb: "Too general. Start with a moment or a detail." } ] } },
    scr: {
      title: "Situation → Problem → Solution", icon: "🧩", story: true,
      idea: "Most good stories have <b>three parts</b>: the <b>situation</b> (where, when, who), the <b>problem</b> (what went wrong) and the <b>solution</b> (what happened in the end). Add a <b>lesson</b> at the end.",
      steps: ["Situation: “It was my first day at NovaByte.”", "Problem: “A user said his computer was dead.”", "Solution: “We found a loose cable and fixed it in two minutes.”", "Lesson: “Now I always check the cables first.”"],
      bad: "We fixed it. There was a cable. It was Monday. John was angry.",
      good: "On Monday, John Pemberton called the helpdesk. His computer didn’t turn on and he had a meeting in 20 minutes. We checked the cables and found a loose one. Two minutes later, his computer was working.",
      practice: { type: "order", q: "Put the story in order: situation → problem → solution → lesson.",
        items: ["Last Friday, the sales team had an important video call with a client.", "Ten minutes before the call, nobody could hear any sound.", "I checked the laptop and saw that the sound was muted, so I turned it on.", "Now I always test the sound before important calls."] } },
    hero: {
      title: "The user is the hero", icon: "🦸", story: true,
      idea: "In good customer stories, the <b>user is the hero</b> and you are the <b>guide</b>. Talk about what the user wants and what the user can do, not only about you.",
      steps: ["Use <em>you</em> more than <em>I</em> or <em>we</em>.", "Say what the user can do now.", "End with the user’s success."],
      bad: "I am an expert, so I fixed the problem very quickly with my advanced skills.",
      good: "You can now open all your files again. Next time, you can fix it yourself: just restart the program.",
      practice: { type: "choose", q: "Which sentence makes the <b>user</b> the hero?",
        options: [
          { t: "Our amazing team solved the problem in record time.", fb: "Here the team is the hero, not the user." },
          { t: "You can now print your report for the 3 pm meeting.", fb: "Yes! The user gets what they wanted.", ok: true },
          { t: "The issue was caused by a driver conflict.", fb: "This explains the problem, but the user is not in the story." } ] } },
    show: {
      title: "Show, don’t tell", icon: "🔎", story: true,
      idea: "Don’t just <b>tell</b> the reader (“It was a bad day”). <b>Show</b> them with details: numbers, times, names, what people said or did.",
      steps: ["Numbers: “twenty people”, “three printers”.", "Times: “at 9:15 am”, “for two hours”.", "Words people said: “My computer is dead!”"],
      bad: "The office had a very big problem and people were not happy.",
      good: "At 9:15 am, all three printers stopped. Twenty people stood next to them with their reports in their hands.",
      practice: { type: "choose", q: "Which sentence <b>shows</b> and doesn’t just tell?",
        options: [
          { t: "The user was very stressed.", fb: "This tells. How do we know he was stressed?" },
          { t: "The user called four times in ten minutes and typed URGENT in capital letters.", fb: "Perfect: we can see the stress.", ok: true },
          { t: "It was a difficult situation for everybody.", fb: "Too general. Add a detail." } ] } },
    bab: {
      title: "Before → After → Bridge", icon: "🌉", story: true,
      idea: "Use this to <b>ask for something</b>, for example a quote or new equipment. <b>Before</b>: the problem now. <b>After</b>: how life will be better. <b>Bridge</b>: what you need to get there.",
      steps: ["Before: “Our laptops take 5 minutes to start.”", "After: “With SSDs they start in 20 seconds.”", "Bridge: “Could you send us a quote for 25 SSDs?”"],
      bad: "Please send us a quote for 25 SSDs.",
      good: "Our laptops take five minutes to start every morning. With SSDs, they could start in 20 seconds and our team could start work on time. Could you send us a quote for 25 SSDs?",
      practice: { type: "order", q: "Put the email to the supplier in order: before → after → bridge.",
        items: ["At the moment, our 30 monitors are very old and some of them flicker.", "New monitors would help our staff work more comfortably and make fewer mistakes.", "Could you please send us a quote for 30 24-inch monitors?"] } },
    plain: {
      title: "Plain English", icon: "✂️",
      idea: "Use <b>short sentences</b> (15–20 words), <b>everyday words</b> and the <b>active voice</b> (“We will fix it”, not “It will be fixed”).",
      steps: ["One idea in each sentence.", "Everyday words: <em>use</em>, not <em>utilise</em>; <em>start</em>, not <em>commence</em>.", "If you need a technical word, explain it."],
      bad: "It has been determined that the utilisation of the obsolete software must be discontinued.",
      good: "We found that the old program is not safe. Please stop using it.",
      practice: { type: "choose", q: "Which sentence is in <b>plain English</b>?",
        options: [
          { t: "Kindly be advised that remediation activities will commence imminently.", fb: "Very formal and difficult. Who? What? When?" },
          { t: "We will start the repair in 10 minutes.", fb: "Yes: short, active and clear.", ok: true },
          { t: "The repair, which was requested by your department, will be started by our team.", fb: "Passive and long. Try “We will start…”." } ] } },
    linkers: {
      title: "Connect your ideas", icon: "🔗",
      idea: "Linking words help the reader follow the order and the reasons. <b>Order</b>: first, then, after that, finally. <b>Reason and result</b>: because, so. <b>Contrast</b>: but, however.",
      steps: ["First, I checked the cables.", "Then I restarted the computer, <b>but</b> it still didn’t work.", "<b>Finally</b>, I replaced the cable, <b>so</b> the monitor worked again."],
      bad: "I checked the cables. I restarted the computer. It didn’t work. I replaced the cable. It worked.",
      good: "First, I checked the cables. Then I restarted the computer, but it still didn’t work. Finally, I replaced the cable, so the monitor worked again.",
      practice: { type: "choose", q: "Complete: “The cable was damaged, ____ we replaced it.”",
        options: [
          { t: "because", fb: "“Because” gives the reason. Here we need the result." },
          { t: "so", fb: "Correct: “so” introduces the result.", ok: true },
          { t: "however", fb: "“However” shows contrast. There is no contrast here." } ] } },
    edit: {
      title: "Edit like a pro", icon: "✅",
      idea: "Good writers always <b>check</b> before they send. Read your text <b>aloud</b>, <b>cut</b> extra words and check the <b>spelling</b> of technical words.",
      steps: ["Read it aloud: if you stop to breathe, the sentence is too long.", "Cut words that don’t add information.", "Check names, times and numbers.", "One idea in each paragraph."],
      bad: "Hi John, so basically what happened is that, as I said before, your computer actually had a problem with a cable that was loose, basically.",
      good: "Hi John, your computer had a loose cable. It’s working now.",
      practice: { type: "choose", q: "What is the main problem with this message? <em>“Dear Mr Pemberton, your computer is reparied. Come to colect it at 3 pm at room 12 or 21.”</em>",
        options: [
          { t: "It is too short.", fb: "Short is good! Look at the details." },
          { t: "Spelling mistakes and the room number is not clear.", fb: "Yes: “repaired”, “collect” and “room 12 or 21?”. Always check details.", ok: true },
          { t: "It doesn’t have a hook.", fb: "A short message to a user doesn’t need a hook. Check the details." } ] } }
  }
};
