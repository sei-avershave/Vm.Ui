// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { ChangeDetectorRef } from '@angular/core';
import { of } from 'rxjs';
import { TeamService } from '../../generated/player-api';
import { AppTeamPermission, AppViewPermission } from '../../generated/vm-api';
import { DialogService } from '../../services/dialog/dialog.service';
import { FileService } from '../../services/file/file.service';
import { UserPermissionsService } from '../../services/permissions/user-permissions.service';
import { TeamsService } from '../../services/teams/teams.service';
import { VmService } from '../../state/vms/vms.service';
import { VmListComponent } from './vm-list.component';

describe('VmListComponent', () => {
  let component: VmListComponent;
  let fixture: ComponentFixture<VmListComponent>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockVmService: jasmine.SpyObj<VmService>;
  let mockFileService: jasmine.SpyObj<FileService>;
  let mockDialogService: jasmine.SpyObj<DialogService>;
  let mockTeamsService: jasmine.SpyObj<TeamsService>;
  let mockPlayerTeamService: jasmine.SpyObj<TeamService>;
  let mockChangeDetectorRef: jasmine.SpyObj<ChangeDetectorRef>;

  beforeEach(waitForAsync(() => {
    // Create mock services
    mockUserPermissionsService = jasmine.createSpyObj(
      'UserPermissionsService',
      ['can'],
    );
    mockVmService = jasmine.createSpyObj('VmService', [
      'GetViewVms',
      'GetTeamVms',
    ]);
    mockFileService = jasmine.createSpyObj('FileService', ['uploadFile']);
    mockDialogService = jasmine.createSpyObj('DialogService', ['confirm']);
    mockTeamsService = jasmine.createSpyObj('TeamsService', ['getViewTeams']);
    mockPlayerTeamService = jasmine.createSpyObj('TeamService', ['getTeams']);
    mockChangeDetectorRef = jasmine.createSpyObj('ChangeDetectorRef', [
      'detectChanges',
      'markForCheck',
    ]);

    // Setup default return values
    mockUserPermissionsService.can.and.returnValue(of(false));
    mockVmService.GetViewVms.and.returnValue(of([]));
    mockTeamsService.getViewTeams.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [VmListComponent],
      providers: [
        { provide: VmService, useValue: mockVmService },
        { provide: FileService, useValue: mockFileService },
        { provide: DialogService, useValue: mockDialogService },
        { provide: TeamsService, useValue: mockTeamsService },
        { provide: TeamService, useValue: mockPlayerTeamService },
        { provide: ChangeDetectorRef, useValue: mockChangeDetectorRef },
        {
          provide: UserPermissionsService,
          useValue: mockUserPermissionsService,
        },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(VmListComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Permission Observables', () => {
    it('should create canUploadTeamIsos$ observable for UploadTeamIsos permission', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(true));
      fixture.detectChanges();

      component.canUploadTeamIsos$.subscribe((result) => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true,
          AppTeamPermission.UploadTeamIsos,
        );
        expect(result).toBe(true);
        done();
      });
    });

    it('should create canUploadViewIsos$ observable for UploadViewIsos permission', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(true));
      fixture.detectChanges();

      component.canUploadViewIsos$.subscribe((result) => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true,
          null,
          AppViewPermission.UploadViewIsos,
        );
        expect(result).toBe(true);
        done();
      });
    });

    it('should create canRevertVms$ observable for RevertVms permission', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(true));
      fixture.detectChanges();

      component.canRevertVms$.subscribe((result) => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true,
          null,
          AppViewPermission.RevertVms,
        );
        expect(result).toBe(true);
        done();
      });
    });

    it('should create canUploadIsos$ that combines team and view upload permissions', (done) => {
      // Setup one permission to be true
      mockUserPermissionsService.can.and.callFake(
        (
          sysPermission,
          teamId,
          primaryTeam,
          teamPermission?: AppTeamPermission,
          viewPermission?: AppViewPermission,
        ) => {
          if (teamPermission === AppTeamPermission.UploadTeamIsos) {
            return of(true);
          }
          if (viewPermission === AppViewPermission.UploadViewIsos) {
            return of(false);
          }
          return of(false);
        },
      );
      fixture.detectChanges();

      component.canUploadIsos$.subscribe((result) => {
        expect(result).toBe(true); // Should be true if either permission is true
        done();
      });
    });

    it('should set canUploadIsos$ to false when user has neither upload permission', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(false));
      fixture.detectChanges();

      component.canUploadIsos$.subscribe((result) => {
        expect(result).toBe(false);
        done();
      });
    });

    it('should set canUploadIsos$ to true when user has only view upload permission', (done) => {
      mockUserPermissionsService.can.and.callFake(
        (
          sysPermission,
          teamId,
          primaryTeam,
          teamPermission?: AppTeamPermission,
          viewPermission?: AppViewPermission,
        ) => {
          if (viewPermission === AppViewPermission.UploadViewIsos) {
            return of(true);
          }
          return of(false);
        },
      );
      fixture.detectChanges();

      component.canUploadIsos$.subscribe((result) => {
        expect(result).toBe(true);
        done();
      });
    });
  });

  describe('ReadOnly Input', () => {
    it('should accept readOnly as input', () => {
      component.readOnly = true;
      fixture.detectChanges();
      expect(component.readOnly).toBe(true);
    });

    it('should not show bulk actions when readOnly is true', () => {
      component.readOnly = true;
      component.vmApiResponded = true;
      fixture.detectChanges();

      const compiled = fixture.nativeElement;
      const actionsButton = compiled.querySelector(
        '[matMenuTriggerFor="actionsMenu"]',
      );
      expect(actionsButton).toBeNull();
    });
  });

  describe('Permission-based Features', () => {
    it('should check canUploadTeamIsos permission on primary team', (done) => {
      fixture.detectChanges();

      component.canUploadTeamIsos$.subscribe(() => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true, // primaryTeam should be true
          AppTeamPermission.UploadTeamIsos,
        );
        done();
      });
    });

    it('should check canUploadViewIsos permission on primary team', (done) => {
      fixture.detectChanges();

      component.canUploadViewIsos$.subscribe(() => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true, // primaryTeam should be true
          null,
          AppViewPermission.UploadViewIsos,
        );
        done();
      });
    });

    it('should check canRevertVms permission on primary team', (done) => {
      fixture.detectChanges();

      component.canRevertVms$.subscribe(() => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true, // primaryTeam should be true
          null,
          AppViewPermission.RevertVms,
        );
        done();
      });
    });
  });

  describe('Input Properties', () => {
    it('should accept canViewView as input', () => {
      component.canViewView = true;
      fixture.detectChanges();
      expect(component.canViewView).toBe(true);
    });

    it('should accept canManageView as input', () => {
      component.canManageView = true;
      fixture.detectChanges();
      expect(component.canManageView).toBe(true);
    });
  });
});
