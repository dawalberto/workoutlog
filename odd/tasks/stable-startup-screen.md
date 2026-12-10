# Stable startup screen
- Paint the same dark surface and static splash from initial HTML through React boot; retain the public intro and guide for no-JavaScript browsers, as well as the existing guide in Settings.
- Wait for scoped local data before showing workouts for guests and signed-in users. Keep waiting for the same signed-in cloud sync conditions. If local hydration fails, show a reload action without treating empty data as ready.
- Keep splash colors aligned with the PWA manifest and cover delayed storage and the pre-JavaScript markup.
