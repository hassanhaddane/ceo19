/* Review build only: a refresh always goes back to the choice between version 1 and version 2. */
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') location.replace('./');
addEventListener('DOMContentLoaded', () => { const a = document.createElement('a'); a.href = './'; a.className = 'pickback'; a.textContent = 'Change version'; document.body.append(a); });
