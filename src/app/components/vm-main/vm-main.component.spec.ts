// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ComnAuthService } from '@cmusei/crucible-common';
import { BehaviorSubject, of } from 'rxjs';
import {
  PermissionService,
  TeamPermissionService,
  UserService,
  TeamPermissionsClaim,
} from '../../generated/player-api';
import {
  AppSystemPermission,
  AppTeamPermission,
  AppViewPermission,
  VmUsageLoggingSessionService,
} from '../../generated/vm-api';
import { SignalRService } from '../../services/signalr/signalr.service';
import { UserPermissionsService } from '../../services/permissions/user-permissions.service';
import { VmTeamsQuery } from '../../state/vm-teams/vm-teams.query';
import { VmUISessionQuery } from '../../state/vm-ui-session/vm-ui-session.query';
import { VmUISessionService } from '../../state/vm-ui-session/vm-ui-session.service';
import { VmsQuery } from '../../state/vms/vms.query';
import { VmService } from '../../state/vms/vms.service';
import { VmMainComponent } from './vm-main.component';

describe('VmMainComponent', () => {
  let component: VmMainComponent;
  let fixture: ComponentFixture<VmMainComponent>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let permissionsSubject: BehaviorSubject<string[]>;
  let teamPermissionsSubject: BehaviorSubject<TeamPermissionsClaim[]>;

  beforeEach(waitForAsync(() => {
    // Create BehaviorSubjects to simulate the service's observables
    permissionsSubject = new BehaviorSubject<string[]>([]);
    teamPermissionsSubject = new BehaviorSubject<TeamPermissionsClaim[]>([]);

    // Create mock services
    mockUserPermissionsService = jasmine.createSpyObj(
      'UserPermissionsService',
      ['load', 'loadTeamPermissions', 'can'],
    );
    mockUserPermissionsService.load.and.returnValue(of([]));
    mockUserPermissionsService.loadTeamPermissions.and.returnValue(of([]));

    const mockVmsQuery = jasmine.createSpyObj('VmsQuery', ['selectAll']);
    mockVmsQuery.selectAll.and.returnValue(of([]));

    const mockSignalRService = jasmine.createSpyObj('SignalRService', [
      'startConnection',
      'joinView',
      'leaveView',
    ]);
    mockSignalRService.startConnection.and.returnValue(Promise.resolve());

    const mockActivatedRoute = {
      queryParamMap: of(new Map()),
    };

    const mockAuthService = jasmine.createSpyObj('ComnAuthService', [
      'setUserTheme',
    ]);
    mockAuthService.user$ = of({ profile: { sub: 'test-user-id' } });

    const mockVmService = jasmine.createSpyObj('VmService', ['GetViewVms']);
    mockVmService.viewId = 'test-view-id';
    mockVmService.teamId = 'test-team-id';

    const mockTeamsQuery = jasmine.createSpyObj('VmTeamsQuery', ['selectAll']);
    mockTeamsQuery.selectAll.and.returnValue(of([]));

    const mockUserService = jasmine.createSpyObj('UserService', ['getUser']);
    mockUserService.getUser.and.returnValue(
      of({ id: 'test-user-id', name: 'Test User' }),
    );

    const mockVmUsageLoggingSessionService = jasmine.createSpyObj(
      'VmUsageLoggingSessionService',
      ['getIsLoggingEnabled'],
    );
    mockVmUsageLoggingSessionService.getIsLoggingEnabled.and.returnValue(
      of(false),
    );

    const mockPermissionService = jasmine.createSpyObj('PermissionService', [
      'getMyPermissions',
    ]);

    const mockVmUISessionService = jasmine.createSpyObj('VmUISessionService', [
      'getCurrentViewId',
      'getCurrentTeamId',
      'loadCurrentView',
    ]);
    mockVmUISessionService.getCurrentViewId.and.returnValue('test-view-id');
    mockVmUISessionService.getCurrentTeamId.and.returnValue('test-team-id');

    const mockVmUISessionQuery = jasmine.createSpyObj('VmUISessionQuery', [
      'selectAll',
      'selectEntity',
    ]);
    mockVmUISessionQuery.selectAll.and.returnValue(of([]));

    const mockTeamPermissionsService = jasmine.createSpyObj(
      'TeamPermissionService',
      ['getMyTeamPermissions'],
    );

    TestBed.configureTestingModule({
      imports: [VmMainComponent],
      providers: [
        { provide: VmsQuery, useValue: mockVmsQuery },
        { provide: SignalRService, useValue: mockSignalRService },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: ComnAuthService, useValue: mockAuthService },
        { provide: VmService, useValue: mockVmService },
        { provide: VmTeamsQuery, useValue: mockTeamsQuery },
        { provide: UserService, useValue: mockUserService },
        {
          provide: VmUsageLoggingSessionService,
          useValue: mockVmUsageLoggingSessionService,
        },
        { provide: PermissionService, useValue: mockPermissionService },
        { provide: VmUISessionService, useValue: mockVmUISessionService },
        { provide: VmUISessionQuery, useValue: mockVmUISessionQuery },
        {
          provide: TeamPermissionService,
          useValue: mockTeamPermissionsService,
        },
        {
          provide: UserPermissionsService,
          useValue: mockUserPermissionsService,
        },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(VmMainComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Permission Initialization', () => {
    it('should load both system and team permissions on init', () => {
      fixture.detectChanges();

      expect(mockUserPermissionsService.load).toHaveBeenCalled();
      expect(
        mockUserPermissionsService.loadTeamPermissions,
      ).toHaveBeenCalledWith('test-view-id');
    });
  });

  describe('Permission Observables', () => {
    beforeEach(() => {
      // Setup mock can() method to return observables
      mockUserPermissionsService.can.and.callFake(
        (
          sysPermission: AppSystemPermission,
          teamId?: string,
          primaryTeam?: boolean,
          teamPermission?: AppTeamPermission,
          viewPermission?: AppViewPermission,
        ) => {
          // Mock implementation that returns based on what's being checked
          if (sysPermission === AppSystemPermission.ViewViews) {
            return of(false); // Default to false
          }
          if (viewPermission === AppViewPermission.ViewView) {
            return of(true); // Default to true for ViewView
          }
          if (viewPermission === AppViewPermission.ManageView) {
            return of(false); // Default to false for ManageView
          }
          if (
            teamPermission === AppTeamPermission.EditTeam ||
            viewPermission === AppViewPermission.EditView
          ) {
            return of(true); // Default to true for edit permissions
          }
          return of(false);
        },
      );
    });

    it('should create canViewViews$ observable for system ViewViews permission', (done) => {
      fixture.detectChanges();

      component.canViewViews$.subscribe((result) => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          AppSystemPermission.ViewViews,
        );
        done();
      });
    });

    it('should create canViewView$ observable for primary team ViewView permission', (done) => {
      fixture.detectChanges();

      component.canViewView$.subscribe((result) => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true,
          null,
          AppViewPermission.ViewView,
        );
        expect(result).toBe(true);
        done();
      });
    });

    it('should create canManageView$ observable for primary team ManageView permission', (done) => {
      fixture.detectChanges();

      component.canManageView$.subscribe((result) => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true,
          null,
          AppViewPermission.ManageView,
        );
        done();
      });
    });

    it('should create readOnly$ observable that inverts edit permissions', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(false));
      fixture.detectChanges();

      component.readOnly$.subscribe((result) => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true,
          AppTeamPermission.EditTeam,
          AppViewPermission.EditView,
        );
        expect(result).toBe(true); // Should be true when can() returns false
        done();
      });
    });

    it('should set readOnly$ to false when user has edit permissions', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(true));
      fixture.detectChanges();

      component.readOnly$.subscribe((result) => {
        expect(result).toBe(false); // Should be false when can() returns true
        done();
      });
    });

    it('should create showUsageLogging$ that combines ViewViews and ViewView permissions', (done) => {
      mockUserPermissionsService.can.and.callFake(
        (sysPermission: AppSystemPermission) => {
          if (sysPermission === AppSystemPermission.ViewViews) {
            return of(true);
          }
          return of(false);
        },
      );
      fixture.detectChanges();

      component.showUsageLogging$.subscribe((result) => {
        expect(result).toBe(true); // Should be true if either permission is true
        done();
      });
    });

    it('should set showUsageLogging$ to false when user has neither ViewViews nor ViewView', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(false));
      fixture.detectChanges();

      component.showUsageLogging$.subscribe((result) => {
        expect(result).toBe(false);
        done();
      });
    });
  });

  describe('Permission-based UI State', () => {
    it('should set canManageTeam based on permissions', () => {
      fixture.detectChanges();
      // canManageTeam is set in the subscription logic
      expect(component.canManageTeam).toBeDefined();
    });
  });
});
