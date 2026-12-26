# Football DNA development audit

## Baseline

The project uses Next.js App Router, a single interactive Arabic RTL dashboard, Mongoose models and three route handlers. The supplied GitHub Pages URL could not be opened during this audit. The local source is the implementation baseline. GitHub Pages cannot run the existing Node.js route handlers.

## Findings

- Assessment choices mix translated display values and stored English values. Initial skill comments and test results look like measured player data even though they are examples.
- The generator repeats the same five exercises, ignores most assessment inputs and equipment, and promises 48-hour recovery without scheduling dates. It also generates maximal sprints for every age.
- Session feedback is stored but the advertised adaptation does not occur. No reassessment history or progress trends are shown.
- The dashboard has no editable equipment, goals or team commitments despite keeping some of these fields in state. Several labels remain English and form labels are not consistently associated with controls.
- Routine use requires a running MongoDB instance. The shared demo profile does not represent separate players. The initial README describes a starter app and there are no automated tests.

## Priorities

1. Extract deterministic planning with a small referenced activity library and explicit scheduling constraints.
2. Make the dashboard usable with a local workspace, editable profile inputs, recorded sessions and assessment history.
3. Show honest progress measures and clear recovery guidance. Preserve the existing visual identity.
4. Add automated domain tests, run lint and build, and document deployment and limitations.

## Reference basis

- [FIFA Training Centre passing and receiving](https://inside.fifa.com/talent-development/fifa-training-centre/news/train-like-a-pro-with-the-fifa-training-centre-making-and-receiving-passes)
- [The FA receiving](https://www.thefa.com/bootroom/resources/coaching/spotlight-on-receiving)
- [The FA 1v1 practice](https://www.thefa.com/bootroom/resources/coaching/what-does-an-effective-1v1-practice-look-like)
- [The FA finishing](https://www.thefa.com/bootroom/resources/coaching/what-should-a-finishing-session-look-like-for-5-11s)
- [AAP guidance on youth rest](https://www.healthychildren.org/English/health-issues/injuries-emergencies/sports-injuries/Pages/Too-Much-Too-Soon-Overtraining.aspx)
