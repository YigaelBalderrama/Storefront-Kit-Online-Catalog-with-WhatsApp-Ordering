import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../../core/auth/auth.service';
import { Contacts } from '../../services/contacts';
import { CONTACT_COPY } from '../../contact.copy';
import { SOCIAL_NETWORKS } from '../../contact.config';

@Component({
  imports: [RouterLink, MatButtonModule, MatIconModule],
  selector: 'app-contact-page',
  styleUrl: './contact-page.scss',
  templateUrl: './contact-page.html',
})
export class ContactPage {
  protected readonly contacts = inject(Contacts);
  protected readonly auth = inject(AuthService);
  protected readonly copy = CONTACT_COPY;
  protected readonly socials = computed(() =>
    SOCIAL_NETWORKS.flatMap((network) => {
      const url = this.contacts.details()?.social[network];
      return url ? [{ network, url, label: this.copy.networks[network] }] : [];
    }),
  );
  protected readonly telephone = computed(
    () => 'tel:' + (this.contacts.details()?.phone.replace(/[^\d+]/g, '') ?? ''),
  );
}
