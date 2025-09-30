import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OrfFinderComponent } from './orf-finder.component';

describe('OrfFinderComponent', () => {
  let component: OrfFinderComponent;
  let fixture: ComponentFixture<OrfFinderComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [OrfFinderComponent]
    });
    fixture = TestBed.createComponent(OrfFinderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
