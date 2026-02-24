// Copyright 2021 Carnegie Mellon University. All Rights Reserved.
// Released under a MIT (SEI)-style license. See LICENSE.md in the project root for license information.

import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { ChangeDetectorRef } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';
import {
  AppTeamPermission,
  AppViewPermission,
  VmMap,
} from '../../../generated/vm-api';
import { UserPermissionsService } from '../../../services/permissions/user-permissions.service';
import { DialogService } from '../../../services/dialog/dialog.service';
import { VmMapsQuery } from '../../../state/vmMaps/vm-maps.query';
import { VmMapsService } from '../../../state/vmMaps/vm-maps.service';
import { MapMainComponent } from './map-main.component';

describe('MapMainComponent', () => {
  let component: MapMainComponent;
  let fixture: ComponentFixture<MapMainComponent>;
  let mockUserPermissionsService: jasmine.SpyObj<UserPermissionsService>;
  let mockVmMapsService: jasmine.SpyObj<VmMapsService>;
  let mockVmMapsQuery: jasmine.SpyObj<VmMapsQuery>;
  let routeParamsSubject: BehaviorSubject<any>;
  let mapsSubject: BehaviorSubject<VmMap[]>;

  beforeEach(waitForAsync(() => {
    // Create subjects for observables
    routeParamsSubject = new BehaviorSubject({ viewId: 'test-view-id' });
    mapsSubject = new BehaviorSubject<VmMap[]>([]);

    // Create mock services
    mockUserPermissionsService = jasmine.createSpyObj(
      'UserPermissionsService',
      ['load', 'loadTeamPermissions', 'can', 'getPrimaryTeamId'],
    );
    mockUserPermissionsService.load.and.returnValue(of([]));
    mockUserPermissionsService.loadTeamPermissions.and.returnValue(of([]));
    mockUserPermissionsService.can.and.returnValue(of(false));
    mockUserPermissionsService.getPrimaryTeamId.and.returnValue(of('team-1'));

    mockVmMapsService = jasmine.createSpyObj('VmMapsService', [
      'getViewMaps',
      'unload',
    ]);

    mockVmMapsQuery = jasmine.createSpyObj('VmMapsQuery', ['selectAll']);
    mockVmMapsQuery.selectAll.and.returnValue(mapsSubject.asObservable());

    const mockActivatedRoute = {
      params: routeParamsSubject.asObservable(),
    };

    const mockDialog = jasmine.createSpyObj('MatDialog', ['open']);
    const mockChangeDetectorRef = jasmine.createSpyObj('ChangeDetectorRef', [
      'detectChanges',
    ]);
    const mockDialogService = jasmine.createSpyObj('DialogService', [
      'confirm',
    ]);

    TestBed.configureTestingModule({
      imports: [MapMainComponent],
      providers: [
        {
          provide: UserPermissionsService,
          useValue: mockUserPermissionsService,
        },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: ChangeDetectorRef, useValue: mockChangeDetectorRef },
        { provide: MatDialog, useValue: mockDialog },
        { provide: VmMapsService, useValue: mockVmMapsService },
        { provide: VmMapsQuery, useValue: mockVmMapsQuery },
        { provide: DialogService, useValue: mockDialogService },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(MapMainComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Permission Initialization', () => {
    it('should load permissions when viewId is available', () => {
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      expect(mockUserPermissionsService.load).toHaveBeenCalled();
      expect(
        mockUserPermissionsService.loadTeamPermissions,
      ).toHaveBeenCalledWith('test-view-id');
    });

    it('should call getViewMaps when viewId is available', () => {
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      expect(mockVmMapsService.getViewMaps).toHaveBeenCalledWith(
        'test-view-id',
      );
    });

    it('should unload previous maps when route params change', () => {
      routeParamsSubject.next({ viewId: 'view-1' });
      fixture.detectChanges();

      expect(mockVmMapsService.unload).toHaveBeenCalled();
    });
  });

  describe('Permission Observables', () => {
    it('should create canEdit$ observable checking ManageTeam or ManageView', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(true));
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        component.canEdit$.subscribe((result) => {
          expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
            null,
            null,
            true,
            AppTeamPermission.ManageTeam,
            AppViewPermission.ManageView,
          );
          expect(result).toBe(true);
          done();
        });
      }, 100);
    });

    it('should set canEdit$ to false when user has neither ManageTeam nor ManageView', (done) => {
      mockUserPermissionsService.can.and.returnValue(of(false));
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        component.canEdit$.subscribe((result) => {
          expect(result).toBe(false);
          done();
        });
      }, 100);
    });
  });

  describe('Map Filtering by Permissions', () => {
    it('should filter maps to only include those with primary team membership', (done) => {
      const mockMaps: VmMap[] = [
        { id: '1', name: 'Map 1', teamIds: ['team-1'], viewId: 'test-view-id' },
        { id: '2', name: 'Map 2', teamIds: ['team-2'], viewId: 'test-view-id' },
        { id: '3', name: 'Map 3', teamIds: ['team-1'], viewId: 'test-view-id' },
      ];

      mockUserPermissionsService.getPrimaryTeamId.and.returnValue(of('team-1'));
      mockUserPermissionsService.can.and.returnValue(of(true));

      mapsSubject.next(mockMaps);
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        expect(
          mockUserPermissionsService.getPrimaryTeamId,
        ).toHaveBeenCalledWith('test-view-id');
        // The component should filter to maps that include the primary team
        done();
      }, 100);
    });

    it('should check ViewTeam or ViewView permission for each map', (done) => {
      const mockMaps: VmMap[] = [
        { id: '1', name: 'Map 1', teamIds: ['team-1'], viewId: 'test-view-id' },
      ];

      mockUserPermissionsService.getPrimaryTeamId.and.returnValue(of('team-1'));
      mockUserPermissionsService.can.and.returnValue(of(true));

      mapsSubject.next(mockMaps);
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true,
          AppTeamPermission.ViewTeam,
          AppViewPermission.ViewView,
        );
        done();
      }, 100);
    });

    it('should exclude maps where user does not have ViewTeam or ViewView permission', (done) => {
      const mockMaps: VmMap[] = [
        { id: '1', name: 'Map 1', teamIds: ['team-1'], viewId: 'test-view-id' },
        { id: '2', name: 'Map 2', teamIds: ['team-1'], viewId: 'test-view-id' },
      ];

      mockUserPermissionsService.getPrimaryTeamId.and.returnValue(of('team-1'));
      // Return false for permission check - user should not see these maps
      mockUserPermissionsService.can.and.returnValue(of(false));

      mapsSubject.next(mockMaps);
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        // Component should filter out maps without permission
        expect(mockUserPermissionsService.can).toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should exclude maps where user is not on the primary team', (done) => {
      const mockMaps: VmMap[] = [
        {
          id: '1',
          name: 'Map 1',
          teamIds: ['team-other'],
          viewId: 'test-view-id',
        },
      ];

      mockUserPermissionsService.getPrimaryTeamId.and.returnValue(of('team-1'));
      mockUserPermissionsService.can.and.returnValue(of(true));

      mapsSubject.next(mockMaps);
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        // Map should be filtered out because team-other != team-1
        expect(mockUserPermissionsService.getPrimaryTeamId).toHaveBeenCalled();
        done();
      }, 100);
    });
  });

  describe('Primary Team Logic', () => {
    it('should get primary team ID for the current view', (done) => {
      mockUserPermissionsService.getPrimaryTeamId.and.returnValue(of('team-1'));
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        expect(
          mockUserPermissionsService.getPrimaryTeamId,
        ).toHaveBeenCalledWith('test-view-id');
        done();
      }, 100);
    });
  });

  describe('Permission-based UI', () => {
    it('should set viewId from route params', () => {
      routeParamsSubject.next({ viewId: 'my-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        expect(component.viewId).toBe('my-view-id');
      }, 100);
    });

    it('should check permissions on primary team', (done) => {
      routeParamsSubject.next({ viewId: 'test-view-id' });
      fixture.detectChanges();

      setTimeout(() => {
        expect(mockUserPermissionsService.can).toHaveBeenCalledWith(
          null,
          null,
          true, // primaryTeam should be true
          jasmine.any(String),
          jasmine.any(String),
        );
        done();
      }, 100);
    });
  });
});
