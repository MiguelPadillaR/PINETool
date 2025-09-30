import { Component } from '@angular/core';

@Component({
  selector: 'app-user-guide',
  templateUrl: './user-guide.component.html',
  styleUrls: ['./user-guide.component.css']
})
export class UserGuideComponent {

  scrollToSection(sectionId: string) {
    const targetSection = document.querySelector('#' + sectionId) as HTMLElement;
    if (targetSection) {
      window.scrollTo({
        top: targetSection.offsetTop,
        behavior: 'smooth'
      });
    }
    console.log("Section selected:", sectionId);
  }
}
