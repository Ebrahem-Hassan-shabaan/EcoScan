const { init, run, get } = require('./db');

const lessons = [
  ["Carbon Footprint Basics", "Your carbon footprint is the total climate pollution created by everyday choices like food, transport, and electricity. EcoScan helps you notice those choices so the next one can be cleaner.", "carbon", 2, "What does a carbon footprint measure?", ["The color of a product label", "Climate pollution from activities", "How much a product weighs", "The number of packages recycled"], 1, "A carbon footprint estimates greenhouse gases connected to daily actions and purchases.", "Good start. The key idea is measuring impact so you can reduce it."],
  ["Reusable Bags Win", "A reusable bag can replace many single-use plastic bags from markets and supermarkets. Keeping one folded in your backpack makes the greener option easy when you shop.", "recycling", 2, "What makes reusable bags helpful?", ["They replace many single-use bags", "They make food last forever", "They remove all waste alone", "They only work for online shopping"], 0, "One durable bag can prevent many disposable bags from being used and thrown away.", "Every missed question is still practice for a cleaner habit."],
  ["Nile Water Mindfulness", "The Nile is central to daily life in Egypt, so small water habits matter. Turning off the tap while brushing or washing dishes saves clean water without changing your whole routine.", "water", 2, "Which habit saves water in the lesson?", ["Leaving taps running", "Turning off the tap while brushing", "Buying more bottled water", "Using hot water only"], 1, "Closing the tap during pauses prevents clean water from going straight down the drain.", "You are building awareness. That is where better habits begin."],
  ["Switch Off Standby", "Chargers, TVs, and consoles can use small amounts of power while idle. Switching off a power strip when devices are not needed cuts quiet energy waste.", "energy", 2, "What does switching off idle devices reduce?", ["Quiet energy waste", "Food packaging", "Tap water minerals", "Recycling quality"], 0, "Idle electronics can still draw power, so switching them off saves electricity.", "Small mistakes are fine. Small switches at home still add up."],
  ["Walk Short Trips", "Short car trips often create more emissions per kilometer because engines are inefficient when cold. Walking nearby errands can save fuel and improve air quality around busy streets.", "transport", 2, "Why are short car trips often inefficient?", ["Cold engines waste more fuel", "Roads become shorter", "Cars recycle plastic", "Fuel becomes water"], 0, "Engines are less efficient at the start of a trip, making very short drives relatively wasteful.", "You are learning the why, not just memorizing the rule."],
  ["Sort Before Recycling", "Recycling works best when paper, plastic, glass, and metal are kept cleaner and separated. Rinsing a container quickly can stop food residue from spoiling a recycling batch.", "recycling", 2, "What can spoil a recycling batch?", ["A clean bottle", "Food residue", "A folded paper bag", "A metal can"], 1, "Food residue can contaminate recyclable material and make it harder to process.", "Close one. Clean and separate are the two recycling words to remember."],
  ["Eat Local Produce", "Local seasonal produce usually travels fewer kilometers before reaching your plate. Choosing Egyptian fruits and vegetables in season can support farmers and reduce transport emissions.", "food", 2, "Why can seasonal local produce be greener?", ["It often travels fewer kilometers", "It never needs water", "It has no packaging by law", "It cannot create waste"], 0, "Shorter transport distances often mean lower emissions before the food reaches you.", "Food choices are complex, and you are getting sharper with each day."],
  ["Bring Your Bottle", "A refillable bottle cuts down on single-use plastic bottles during school, work, or long Cairo commutes. It also makes hydration cheaper over time.", "plastic", 2, "What does a refillable bottle mainly reduce?", ["Single-use plastic bottles", "Solar energy", "Public transport", "Organic farming"], 0, "Using one bottle repeatedly avoids buying and discarding many disposable bottles.", "That one was about repetition: reuse beats single use."],
  ["LED Light Savings", "LED bulbs use much less electricity than older incandescent bulbs and last longer. Replacing the most-used bulbs first gives the fastest savings.", "energy", 2, "Which bulbs should you replace first for quick savings?", ["Least-used bulbs", "Most-used bulbs", "Decorative bulbs only", "Outdoor bulbs only"], 1, "Changing lights that run often saves more electricity than changing rarely used lights.", "You are thinking like an energy saver already."],
  ["Food Waste Check", "Wasted food also wastes the water, fuel, and labor used to grow and transport it. Checking the fridge before shopping helps you buy only what you will use.", "food", 2, "What is one way to reduce food waste?", ["Shop without checking home", "Check the fridge before shopping", "Ignore leftovers", "Buy only imported food"], 1, "A quick fridge check prevents duplicate purchases and helps meals get used.", "Food waste is sneaky. Spotting it is progress."],
  ["Cairo Air Choices", "Busy traffic contributes to poor air quality in large cities. Sharing rides, using metro routes, or walking short distances can reduce vehicle emissions.", "transport", 2, "Which choice can reduce traffic emissions?", ["Sharing rides", "Idling longer", "Driving alone more often", "Removing trees"], 0, "Shared and public trips reduce emissions per person compared with many separate cars.", "Transport questions get easier when you compare emissions per person."],
  ["Plastic Bag Habit", "Plastic bags are used briefly but can remain in the environment for a long time. Saying no to a bag for small purchases is a quick everyday win.", "plastic", 2, "What is the quick win from the lesson?", ["Ask for extra bags", "Say no to a bag for small purchases", "Use a bag once then throw it away", "Avoid all shopping"], 1, "Small purchases often do not need a new disposable bag at all.", "You are close. The simplest bag is often no bag."],
  ["Solar In Egypt", "Egypt has strong sunlight, which makes solar energy a practical renewable option in many places. Solar panels turn sunlight into electricity without burning fuel while operating.", "energy", 2, "What do solar panels turn into electricity?", ["Sunlight", "Plastic bags", "Tap water", "Food scraps"], 0, "Solar panels generate electricity from sunlight, which Egypt has in abundance.", "The sun is the clue here. You will catch it next time."],
  ["Sekem And Organic Farming", "Sekem is an Egyptian example of agriculture focused on organic and biodynamic practices. Organic farms avoid many synthetic pesticides and focus on soil health.", "egypt-local", 2, "What does the lesson say organic farms focus on?", ["Soil health", "Longer traffic jams", "More single-use plastic", "Burning fuel"], 0, "Organic practices often emphasize healthier soil and reduced synthetic chemical use.", "Nice try. Farming impact starts in the soil."],
  ["Cold Wash When Possible", "Heating water uses extra energy in laundry. Washing clothes cold when they are not heavily soiled can cut electricity use and still clean everyday loads.", "energy", 2, "Why can cold washing save energy?", ["It avoids heating water", "It creates more detergent", "It dries clothes instantly", "It recycles cotton"], 0, "A large part of laundry energy can go into heating water.", "Laundry has hidden energy costs. Now you know where to look."],
  ["Repair Before Replace", "Repairing a bag, phone cable, or shirt keeps materials in use for longer. Extending product life reduces the need to manufacture and ship replacements.", "consumption", 2, "What does repair mainly extend?", ["Product life", "Traffic time", "Tap pressure", "Plastic pollution"], 0, "Repair keeps useful items working and delays the need for new production.", "The greenest product is often the one already in your hands."],
  ["Choose Concentrated Products", "Concentrated cleaners can reduce packaging and transport weight because less water is shipped in the bottle. Using the right dose also prevents waste.", "consumption", 2, "Why can concentrated cleaners lower impact?", ["Less water is shipped", "They need no container", "They make electricity", "They replace all recycling"], 0, "Shipping smaller, concentrated products can reduce packaging and transport emissions.", "Concentrated means less bulk moving around."],
  ["Compost Food Scraps", "Fruit peels, coffee grounds, and vegetable scraps can become compost instead of landfill waste. Compost returns nutrients to soil and can support balcony plants.", "waste", 2, "What can compost do?", ["Return nutrients to soil", "Power a car engine", "Create single-use plastic", "Increase landfill methane by design"], 0, "Compost turns organic scraps into material that supports soil and plants.", "Waste can become a resource. That is the big idea."],
  ["Read Carbon Labels", "Carbon scores help compare products that seem similar. When two choices meet your needs, picking the lower-impact one is an easy climate decision.", "carbon", 2, "How can carbon scores help?", ["Compare similar products", "Guarantee perfect health", "Replace all prices", "Show phone battery life"], 0, "Scores make environmental impact easier to compare while shopping.", "EcoScan is about better comparisons, one product at a time."],
  ["Public Transport Math", "A bus or metro trip spreads emissions across many passengers. Even when the vehicle uses fuel, the per-person impact is often lower than driving alone.", "transport", 2, "Why can public transport have lower per-person impact?", ["Many passengers share the trip", "It never uses energy", "It only travels downhill", "It removes all traffic lights"], 0, "Shared vehicles divide the trip impact across many people.", "Think per person and this topic becomes clearer."],
  ["Smart AC Settings", "Air conditioning uses a lot of electricity in hot months. Setting a moderate temperature and cleaning filters helps cooling work efficiently.", "energy", 3, "What helps AC cooling work efficiently?", ["Cleaning filters", "Blocking vents", "Opening windows while cooling", "Setting the lowest temperature always"], 0, "Clean filters and moderate settings reduce the effort needed to cool a room.", "Comfort and efficiency can work together."],
  ["Buy Durable Basics", "A durable lunchbox, bottle, or tote can prevent many disposable purchases. The impact is lower when you actually use it often.", "consumption", 3, "When is a durable item most useful?", ["When used often", "When kept unused", "When thrown away quickly", "When bought in duplicates"], 0, "Reusable items pay off through repeated use.", "Reuse is a habit, not just an object."],
  ["Plan Errands Together", "Combining errands into one route reduces repeated trips. Planning a simple route before leaving can save fuel, time, and emissions.", "transport", 3, "What does combining errands reduce?", ["Repeated trips", "All walking", "Food freshness", "Solar output"], 0, "One planned route can replace several separate journeys.", "Route planning is a quiet climate tool."],
  ["Mind The Packaging", "Packaging protects products, but extra layers create extra waste. Choosing refill packs or simpler packaging can reduce what goes into the bin.", "waste", 3, "Which choice can reduce packaging waste?", ["Refill packs", "Extra wrapping", "Tiny single portions every day", "Double bags"], 0, "Refills and simpler packaging reduce material discarded after use.", "Packaging is visible impact. You are learning to spot it."],
  ["Efficient Cooking", "Putting a lid on a pot keeps heat in and can cook food faster. Matching pan size to burner size also avoids wasted heat.", "food", 3, "What keeps heat in while cooking?", ["A pot lid", "A running tap", "An open freezer", "A plastic bag"], 0, "A lid traps heat, helping food cook with less energy.", "Kitchen energy is practical. Small moves matter."],
  ["Choose Better Deliveries", "Delivery impact rises with long distances, rush trips, and excess packaging. Grouping orders or choosing nearby options can lower the footprint.", "consumption", 3, "What can lower delivery impact?", ["Choosing nearby options", "Ordering one item many times", "Requesting extra packaging", "Always choosing rush delivery"], 0, "Nearby and grouped orders usually reduce travel and packaging waste.", "Convenience has a footprint; planning trims it."],
  ["Balcony Greenery", "Plants on balconies and windowsills can cool small spaces, support mood, and make nature visible in dense neighborhoods. Native or hardy plants usually need less water.", "egypt-local", 3, "Which plants usually need less water?", ["Native or hardy plants", "Only imported tropical plants", "Plastic plants", "Plants kept in darkness"], 0, "Plants adapted to local conditions tend to need less care and water.", "Green spaces start small. Even a windowsill counts."],
  ["Share What You Learn", "Eco habits spread faster when friends see them working. Sharing one useful tip without judging others can make climate action feel normal.", "community", 3, "How should you share eco tips?", ["Usefully and without judging", "By blaming everyone", "Only with long lectures", "Never share them"], 0, "Positive, practical sharing helps others try a habit without feeling attacked.", "Community change works best with warmth."],
  ["Track Your Progress", "Progress becomes motivating when you can see it. Checking completed lessons and scan results helps you notice patterns and choose the next habit.", "carbon", 3, "Why track progress?", ["To notice patterns", "To avoid learning", "To spend more fuel", "To hide completed lessons"], 0, "Tracking shows what is working and where your next change can happen.", "Data is feedback, not pressure."],
  ["Your 30-Day Eco Identity", "Thirty days of small choices can shift how you see yourself: not perfect, but active. Keep scanning, questioning, and choosing the cleaner option when it is available.", "community", 5, "What identity does the final lesson encourage?", ["Active, not perfect", "Never making mistakes", "Ignoring small choices", "Stopping after one scan"], 0, "Sustainable living is built through repeated active choices, not perfection.", "Finishing strong means carrying the habit forward."]
].map(([title, content, category, coin_reward, question, options, correct_index, explanation, encouragement], index) => ({
  day_number: index + 1,
  title,
  content,
  category,
  coin_reward,
  question,
  options,
  correct_index,
  explanation,
  encouragement,
}));

async function seedJourney() {
  await init();
  const existing = await get('SELECT COUNT(*) AS count FROM eco_journey_lessons');
  if (existing.count >= 30) {
    console.log(`Eco Journey already has ${existing.count} lessons. Skipping seed.`);
    return;
  }

  for (const lesson of lessons) {
    await run(
      `INSERT OR IGNORE INTO eco_journey_lessons
       (day_number, title, content, category, coin_reward, question, options, correct_index, explanation, encouragement)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lesson.day_number,
        lesson.title,
        lesson.content,
        lesson.category,
        lesson.coin_reward,
        lesson.question,
        JSON.stringify(lesson.options),
        lesson.correct_index,
        lesson.explanation,
        lesson.encouragement,
      ]
    );
  }

  const total = await get('SELECT COUNT(*) AS count FROM eco_journey_lessons');
  console.log(`Eco Journey seed complete: ${total.count} lessons available.`);
}

seedJourney()
  .catch((err) => {
    console.error('Eco Journey seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => {
    setTimeout(() => process.exit(process.exitCode || 0), 50);
  });
