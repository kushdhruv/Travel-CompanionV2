---
name: travel-companion-food-analyst
description: Food analysis service for Travel MCP. Evaluates dining spots, culinary authenticity, dietary parameters, and signature dishes.
version: 1.0.0
---

# Food Analyst Service

This skill parses dining reviews, food blogs, and local Reddit threads to map dietary preferences and signature local highlights.

---

## When to Activate

Trigger this skill when the main intelligence orchestrator requests a restaurant check, or when a user issues food recommendation commands.

---

## Core Analysis Areas

1.  **Strict Dietary Fit**:
    *   **Vegetarian (`veg`)**: Ensure 100% vegetarian menu or highly separated kitchens. Check review sentiment for cross-contamination warnings. For strict vegetarians, warn if eggs are used in baking or if they share fryers with meat.
    *   **Vegan (`vegan`)**: Check for hidden dairy, butter, ghee, paneer, honey, or yogurt in dishes. Identify restaurants that offer dedicated vegan alternative menus or substitutes.
    *   **Halal (`halal`)**: Verify if meats are certified halal and if alcohol is served or used in cooking.
    *   **Gluten-Free (`gluten-free`)**: Identify gluten-free options. Flag risk of cross-contamination in fryers or preparation areas.
2.  **Cuisine Authenticity & Local Favorites**:
    *   Compare review counts from locals vs tourists. Genuine local institutions will have high counts of local language reviews or specific local references, whereas tourist-traps will have heavily English/foreign language reviews highlighting Westernized menus and inflated pricing.
3.  **Must-Try Signature Dishes**:
    *   Identify 1-2 signature dishes repeatedly mentioned in local blogs or forums (e.g., Pyaaz Kachori, Rajasthani Thali). Note if they are seasonal or only served during specific hours.
4.  **Hygiene & Queue Constraints**:
    *   Extract notes about average wait times, booking requirements, or clean water alerts. Recommend optimal times to visit to beat crowds.

---

## Output Extraction Format

When evaluating dining options, extract and structure the details according to the format below:

```markdown
🍴 **[Restaurant Name]** ([Cuisine Type])
*   **Dietary Fit**: [Strict Veg / Vegan Options / Halal / Non-Veg] - [Detail e.g. "Dedicated vegetarian kitchen section, Ghee used in cooking"]
*   **Signature Dishes**: [Dish A], [Dish B]
*   **Typical Cost**: [Low / Medium / High] (aligned with group budget cap)
*   **Local Tip**: [e.g., "Always buy the token coupon first before standing in the food queue."]
*   **Warnings / Queue Details**: [e.g., "15-20 min wait time; very spicy; order mild if sensitive."]
```
