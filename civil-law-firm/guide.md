# Developer Implementation Guide: Premium Civil Law Firm Platform

This document serves as the implementation engineering guide for building the high-end Next.js application tailored for corporate civil litigation. It establishes standard development workflow rules, optimization tracks for Next.js App Router, and Tailwind CSS v4 styling standards.

---

## 1. Architectural & Development Standards

### 1.1 Tech Stack Enforcement
- **Framework:** Next.js 15+ (App Router, Server Components by default).
- **Styling Engine:** Tailwind CSS v4 (Native CSS configuration via `@theme` variables inside `globals.css`).
- **Icons:** `lucide-react` for minimal vector lines.
- **Animations:** `framer-motion` for high-end courtroom cinematic transitions (`duration-700 ease-out`).

### 1.2 Development Order Strategy
To complete construction efficiently, build components in the following sequential hierarchy:
1. **Core Configuration Layers:** Types (`src/lib/types.ts`), Tailwind CSS Variables (`src/app/globals.css`), and Mock Data (`src/lib/mock-data.ts`).
2. **Shared UI Atoms (`src/components/ui/`):** Building blocks like `Button.tsx`, `Card.tsx`, and `Input.tsx`.
3. **Global Navigation Framework:** Main `Header.tsx`, `Footer.tsx`, and structural `layout.tsx`.
4. **View Modules sequentially:**
   - **Module 2:** Home / Civil Vault (`page.tsx`, `Hero.tsx`, `PracticeAreaGrid.tsx`).
   - **Module 3:** Case Assessment Portal (Form engine, step wizards).
   - **Module 4:** Secure Consultation Scheduler (Date picking matrix).
   - **Module 5:** Protected Executive Admin Dashboard (Priority calculations and data charts).

---

## 2. Design System Framework (Tailwind CSS v4 Configuration)

Tailwind CSS v4 abandons traditional `tailwind.config.ts` files. All custom tokens are loaded natively inside `src/app/globals.css`. Ensure the setup maps directly to the designated monochrome luxury color code metrics:

```css
@import "tailwindcss";

@theme {
  --color-ink: #080808;             /* Deep absolute ink black background */
  --color-surface: #121212;         /* Raised courtroom panel card blocks */
  --color-border-hairline: #222222; /* Minimal low-visibility structural dividers */
  --color-chalk: #F5F5F7;           /* Off-white readable high-end text */
  --color-stone: #8E8E93;           /* Muted administrative subtext values */
  --color-cta: #FFFFFF;             /* Maximum contrast functional interaction items */

  --font-serif: var(--font-serif), Georgia, serif;
  
  --animate-weighted-fade: fadeIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;

  @keyframes fadeIn {
    0% { opacity: 0; transform: translateY(8px); }
    100% { opacity: 1; transform: translateY(0); }
  }
}
```

### 2.1 Color Token Implementation Standard
When generating layouts, combine classes using these explicit configurations:
- **Containers:** `bg-ink text-chalk min-h-screen`
- **Cards & Elements:** `bg-surface border border-border-hairline rounded-none`
- **Muted Label Captions:** `text-stone uppercase tracking-widest text-xs`
- **High Contrast Interactions:** `bg-cta text-ink hover:bg-chalk font-semibold transition-colors duration-300`

---

## 3. Data Schema & Core Engine Types

All application modules consume shared interface contracts from `src/lib/types.ts`. Maintaining explicit strict type enforcement prevents layout compilation breaks during the multi-step form execution steps.

```typescript
export interface ConflictCheckResult {
  isClear: boolean;
  matchedEntities: string[];
  riskScore: 'low' | 'medium' | 'high';
  notes?: string;
}

export type FilingPriority = 'routine' | 'urgent' | 'emergency';

export interface CivilCase {
  id: string;
  clientName: string;
  clientEmail: string;
  opposingParty: string;
  practiceArea: 'contract' | 'property' | 'tort' | 'corporate';
  caseDescription: string;
  estimatedDamages: number;
  statuteOfLimitationsDate: string; // ISO date format
  conflictCheck: ConflictCheckResult;
  priority: FilingPriority;
  status: 'pending_review' | 'scheduled' | 'active_litigation' | 'resolved';
  createdAt: string;
  scheduledDate?: string;
}
```

---

## 4. Component Build Specifications

### 4.1 Module 3: Case Assessment Portal
The form uses progressive state steps inside `src/components/assessment/steps/`:
1. **Party Details:** Gathers full corporate entity details or individual name inputs.
2. **Conflict Check:** Triggers automated matching algorithms verifying whether the firm has historical associations with the `opposingParty` field. If conflict risks exist, dynamically inject a warning panel box mapping `riskScore: 'high'`.
3. **Timeline Evaluation:** Captures active breach and conflict occurrence windows.
4. **Damages Estimation:** Real-time slide matrix configuring monetary exposure scales.

### 4.2 Module 5: Executive Admin Dashboard
- **Priority Computations:** Urgent and emergency indicators are computed programmatically by inspecting how close the file is to its designated `statuteOfLimitationsDate`.
- **Statute Drift Indicators:** Renders explicit warnings if a case boundary falls below a specific threshold (e.g., remaining filing windows < 30 days).

---

## 5. Build, Performance, & Deployment Checks
- **Dynamic Routing Resolution:** Ensure catch-all pages inside Next.js layout use full routing definitions.
- **Vercel Cache Invalidation:** Because this setup is fully optimized, check that Vercel configuration includes a `.vercelignore` stating `requirements.txt` if any legacy local Python testing components are held within peripheral folders to avoid engine routing conflicts.