# Sentinel Memory Evaluation

## Evaluation Methodology

### Objective
Compare agent recommendation quality with **Memory OFF** vs **Memory ON** modes to measure the value of organizational memory in incident response.

### Approach
1. Select a representative set of incidents from `data/incidents/`
2. For each incident, run the agent in both modes:
   - **Memory OFF**: Agent analyzes incident without retrieving historical memories
   - **Memory ON**: Agent retrieves relevant memories via Hindsight RECALL and REFLECT
3. Compare:
   - Recommendation relevance
   - Confidence scores
   - Historical evidence usage
   - Explanation quality

### Metrics
- **Historical relevance**: Are retrieved memories actually relevant to the current incident?
- **Recommendation relevance**: Do memory-backed recommendations align with known successful responses?
- **Confidence**: Does memory ON produce higher confidence scores?
- **Explanation quality**: Are explanations grounded in historical evidence?

### Current Status
Evaluation script (`backend/scripts/evaluate_memory_modes.py`) is functional. Due to network restrictions on the current machine, live Hindsight calls fail with `getaddrinfo failed`. The script records failures in `docs/evaluation_results.json` for later re-run in a network environment with Hindsight access.

### Next Steps
1. Run evaluation from a network with Hindsight access
2. Compare actual recommendation differences
3. Document measured improvement percentages
4. Update presentation with real evaluation data
