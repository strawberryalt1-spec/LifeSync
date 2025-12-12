import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet, IonHeader, IonToolbar } from '@ionic/angular/standalone';
import { Storage } from './services/storage';
import { Friend } from './services/friend';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [IonApp, IonRouterOutlet, IonHeader, IonToolbar],
})
export class AppComponent {
  constructor(private storage: Storage, private friendService: Friend) {
    // Light-only app: do not apply or read theme; ensure friendships normalized
    try {
      this.friendService.normalizeFriends();
    } catch (e) {
      console.error('Failed to normalize friends', e);
    }

    // Allow per-window session via URL param `?as=username` so multiple local dev instances
    // or windows can act as different users without logging out.
    try {
      const url = new URL(window.location.href);
      const as = url.searchParams.get('as') || url.searchParams.get('user');
      if (as) {
        try { sessionStorage.setItem('currentUser', as); } catch (e) {}
      }
    } catch (e) {}

    // Observe when Ionic hides pages (sets aria-hidden="true") and make them inert
    // Also blur any focused element inside a page that is being hidden to avoid
    // accessibility issues where focused elements become inaccessible.
    try {
      const observer = new MutationObserver(mutations => {
        for (const m of mutations) {
          if (m.type === 'attributes' && m.attributeName === 'aria-hidden') {
            const target = m.target as HTMLElement;
            const val = target.getAttribute('aria-hidden');
            if (val === 'true') {
              try {
                // set inert to prevent focus and interaction
                // @ts-ignore - inert may not be in TS lib
                target.inert = true;
              } catch (e) {}
              // if the currently focused element is inside this hidden target, blur it
              const active = document.activeElement as HTMLElement | null;
              if (active && target.contains(active)) {
                try { active.blur(); } catch (e) {}
                try { (document.body as HTMLElement).focus(); } catch (e) {}
              }
            } else {
              try {
                // unset inert when aria-hidden removed
                // @ts-ignore
                target.inert = false;
              } catch (e) {}
            }
          }
        }
      });
      observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['aria-hidden'] });
    } catch (e) {
      console.warn('MutationObserver not available', e);
    }
  }
}
