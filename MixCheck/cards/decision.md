# Checkout comparison protocol
Question: Did completion improve at the baseline channel mix?
Unit: one distinct eligible checkout with a final outcome. A retry belongs to the same checkout. No missing outcomes, changing definitions or duplicated checkouts are permitted. All examples are fictional.
For each channel, divide successful checkouts by eligible checkouts. Hold the first period's volume shares fixed. Reweight the second period's rates with those shares and subtract the first period's overall rate. A positive difference means IMPROVED, negative means DECLINED, zero means FLAT. If a baseline channel has no later observations, report UNKNOWN. Never turn missing observations into zero successes. Reject invalid counts.
Report percentage points. The observed change equals this fixed-mix difference plus the effect of changing weights at later rates. That split uses baseline weights by design. It describes these samples only. No causal or population conclusion follows.
