# HOCHWALD v4 · work log

## 13 December 2026 · Setup

- Confirmed the branch tip from GitHub and started the isolated development branch from `d8c55b519c774b5058b9463911511d832b2335f5`. The presentation workflow publishes the entire checked-out portfolio. Left it untouched.
- The existing build passes, including the calculator check. Served its unmodified output locally for a baseline. No GPU device is exposed. Browser graphics use software rendering.
- Created a private source area and a local development environment under the ignored work directory. The system Blender is 4.3.2. The project pipeline uses bpy 5.3.1 in a separate Python 3.13 environment.
