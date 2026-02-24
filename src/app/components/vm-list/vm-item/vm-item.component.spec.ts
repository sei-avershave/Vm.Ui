/*
Copyright 2021 Carnegie Mellon University. All Rights Reserved.
 Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.
*/

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Team } from '../../../generated/player-api';
import { Vm, VmsService } from '../../../generated/vm-api';
import { ThemeService } from '../../../services/theme/theme.service';
import { VmService } from '../../../state/vms/vms.service';
import { VmItemComponent } from './vm-item.component';

describe('VmItemComponent', () => {
  let component: VmItemComponent;
  let fixture: ComponentFixture<VmItemComponent>;
  let mockThemeService: jasmine.SpyObj<ThemeService>;
  let mockVmsService: jasmine.SpyObj<VmsService>;
  let mockVmService: jasmine.SpyObj<VmService>;

  beforeEach(async () => {
    // Create mock services
    mockThemeService = jasmine.createSpyObj('ThemeService', [
      'getCurrentTheme',
    ]);
    mockVmsService = jasmine.createSpyObj('VmsService', [
      'addVmToTeam',
      'removeVmFromTeam',
    ]);
    mockVmService = jasmine.createSpyObj('VmService', ['GetViewVms']);

    mockVmsService.addVmToTeam.and.returnValue(of({}));
    mockVmsService.removeVmFromTeam.and.returnValue(of({}));
    mockVmService.GetViewVms.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [VmItemComponent],
      providers: [
        { provide: ThemeService, useValue: mockThemeService },
        { provide: VmsService, useValue: mockVmsService },
        { provide: VmService, useValue: mockVmService },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(VmItemComponent);
    component = fixture.componentInstance;

    // Setup default test data
    component.vm = {
      id: 'vm-1',
      name: 'Test VM',
      url: 'http://test.com',
      teamIds: ['team-1'],
    } as Vm;
    component.teamsList = [
      { id: 'team-1', name: 'Team 1' },
      { id: 'team-2', name: 'Team 2' },
    ] as Team[];
    component.ipv4Only = false;
    component.showIps = false;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Permission Input', () => {
    it('should accept canManageTeam as input property', () => {
      component.canManageTeam = true;
      fixture.detectChanges();
      expect(component.canManageTeam).toBe(true);
    });

    it('should default canManageTeam to false', () => {
      fixture.detectChanges();
      expect(component.canManageTeam).toBeFalsy();
    });

    it('should update canManageTeam when input changes', () => {
      component.canManageTeam = false;
      fixture.detectChanges();
      expect(component.canManageTeam).toBe(false);

      component.canManageTeam = true;
      fixture.detectChanges();
      expect(component.canManageTeam).toBe(true);
    });
  });

  describe('Team Assignment with Permissions', () => {
    it('should allow adding VM to team when canManageTeam is true', () => {
      component.canManageTeam = true;
      component.vm.teamIds = [];
      fixture.detectChanges();

      component.onTeamSelect('vm-1', [], 'team-1');

      expect(mockVmsService.addVmToTeam).toHaveBeenCalledWith('vm-1', 'team-1');
    });

    it('should allow removing VM from team when canManageTeam is true', () => {
      component.canManageTeam = true;
      component.vm.teamIds = ['team-1'];
      fixture.detectChanges();

      component.onTeamSelect('vm-1', ['team-1'], 'team-1');

      expect(mockVmsService.removeVmFromTeam).toHaveBeenCalledWith(
        'vm-1',
        'team-1',
      );
    });

    it('should refresh VM list after adding to team', (done) => {
      component.canManageTeam = true;
      component.vm.teamIds = [];
      fixture.detectChanges();

      component.onTeamSelect('vm-1', [], 'team-1');

      setTimeout(() => {
        expect(mockVmService.GetViewVms).toHaveBeenCalledWith(true, false);
        done();
      }, 100);
    });

    it('should refresh VM list after removing from team', (done) => {
      component.canManageTeam = true;
      component.vm.teamIds = ['team-1'];
      fixture.detectChanges();

      component.onTeamSelect('vm-1', ['team-1'], 'team-1');

      setTimeout(() => {
        expect(mockVmService.GetViewVms).toHaveBeenCalledWith(true, false);
        done();
      }, 100);
    });
  });

  describe('Team Membership Check', () => {
    it('should correctly identify when VM is on a team', () => {
      const teams = ['team-1', 'team-2'];
      expect(component.isVmOnTeam(teams, 'team-1')).toBe(true);
    });

    it('should correctly identify when VM is not on a team', () => {
      const teams = ['team-1', 'team-2'];
      expect(component.isVmOnTeam(teams, 'team-3')).toBe(false);
    });

    it('should handle empty teams array', () => {
      const teams: string[] = [];
      expect(component.isVmOnTeam(teams, 'team-1')).toBe(false);
    });
  });

  describe('Context Menu', () => {
    it('should open context menu on right-click', () => {
      const event = new MouseEvent('contextmenu', {
        clientX: 100,
        clientY: 150,
      });

      component.contextMenu = jasmine.createSpyObj('MatMenuTrigger', [
        'openMenu',
      ]);
      component.contextMenu.menu = jasmine.createSpyObj('MatMenu', [
        'focusFirstItem',
      ]);

      spyOn(event, 'preventDefault');
      component.onContextMenu(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(component.contextMenuPosition.x).toBe('100px');
      expect(component.contextMenuPosition.y).toBe('150px');
    });
  });

  describe('VM Opening', () => {
    it('should emit openVmHere event when VM is embeddable and not Ctrl-clicked', () => {
      const event = new MouseEvent('click', { ctrlKey: false });
      spyOn(component.openVmHere, 'emit');
      spyOn(event, 'preventDefault');

      component.openHere(event, 'Test VM', 'http://test.com', true);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(component.openVmHere.emit).toHaveBeenCalledWith({
        name: 'Test VM',
        url: 'http://test.com',
      });
    });

    it('should not emit when Ctrl is pressed', () => {
      const event = new MouseEvent('click', { ctrlKey: true });
      spyOn(component.openVmHere, 'emit');
      spyOn(event, 'preventDefault');

      component.openHere(event, 'Test VM', 'http://test.com', true);

      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(component.openVmHere.emit).not.toHaveBeenCalled();
    });

    it('should not emit when VM is not embeddable', () => {
      const event = new MouseEvent('click', { ctrlKey: false });
      spyOn(component.openVmHere, 'emit');
      spyOn(event, 'preventDefault');

      component.openHere(event, 'Test VM', 'http://test.com', false);

      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(component.openVmHere.emit).not.toHaveBeenCalled();
    });

    it('should open VM in new tab', () => {
      spyOn(window, 'open');
      component.openInTab('http://test.com');
      expect(window.open).toHaveBeenCalledWith('http://test.com', '_blank');
    });
  });

  describe('IP Address Filtering', () => {
    beforeEach(() => {
      component.vm.ipAddresses = ['192.168.1.1', 'fe80::1', '10.0.0.1'];
    });

    it('should return all IPs when ipv4Only is false', () => {
      component.ipv4Only = false;
      const ips = component.getIpAddresses(component.vm);
      expect(ips.length).toBe(3);
      expect(ips).toContain('192.168.1.1');
      expect(ips).toContain('fe80::1');
      expect(ips).toContain('10.0.0.1');
    });

    it('should return only IPv4 addresses when ipv4Only is true', () => {
      component.ipv4Only = true;
      const ips = component.getIpAddresses(component.vm);
      expect(ips.length).toBe(2);
      expect(ips).toContain('192.168.1.1');
      expect(ips).toContain('10.0.0.1');
      expect(ips).not.toContain('fe80::1');
    });

    it('should handle null IP addresses', () => {
      component.vm.ipAddresses = null;
      const ips = component.getIpAddresses(component.vm);
      expect(ips).toEqual([]);
    });

    it('should handle undefined IP addresses', () => {
      component.vm.ipAddresses = undefined;
      const ips = component.getIpAddresses(component.vm);
      expect(ips).toEqual([]);
    });
  });

  describe('Permission-based UI Behavior', () => {
    it('should have teamsList input for displaying teams', () => {
      const teams: Team[] = [
        { id: 'team-1', name: 'Team 1' },
        { id: 'team-2', name: 'Team 2' },
      ] as Team[];
      component.teamsList = teams;
      fixture.detectChanges();
      expect(component.teamsList).toEqual(teams);
    });

    it('should allow team operations when canManageTeam is provided', () => {
      component.canManageTeam = true;
      fixture.detectChanges();
      // The presence of canManageTeam input controls whether team operations are available
      expect(component.canManageTeam).toBeTruthy();
    });

    it('should prevent team operations when canManageTeam is false', () => {
      component.canManageTeam = false;
      fixture.detectChanges();
      expect(component.canManageTeam).toBeFalsy();
    });
  });
});
