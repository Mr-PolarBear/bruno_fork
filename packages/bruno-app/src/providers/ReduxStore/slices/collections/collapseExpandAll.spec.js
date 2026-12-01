let mockUidSeq = 0;
jest.mock('utils/common', () => ({
  ...jest.requireActual('utils/common'),
  uuid: () => `test-uid-${++mockUidSeq}`
}));

import reducer, {
  collapseAllCollections,
  expandCollectionsToFolders,
  expandCollectionsToRequests,
  collectionAddFileEvent,
  collectionAddDirectoryEvent,
  collectionUnlinkDirectoryEvent
} from './index';

const createMockState = () => ({
  collections: [
    {
      uid: 'col-1',
      name: 'Collection 1',
      collapsed: false,
      items: [
        {
          uid: 'folder-1',
          type: 'folder',
          name: 'Users',
          collapsed: false,
          items: [
            {
              uid: 'folder-1-1',
              type: 'folder',
              name: 'Admin',
              collapsed: true,
              items: [
                {
                  uid: 'req-1',
                  type: 'http-request',
                  name: 'Get User',
                  collapsed: false
                }
              ]
            }
          ]
        },
        {
          uid: 'req-root',
          type: 'http-request',
          name: 'Health Check',
          collapsed: false
        }
      ]
    },
    {
      uid: 'col-2',
      name: 'Collection 2',
      collapsed: true,
      items: []
    }
  ]
});

describe('collections slice bulk collapse / expand reducers', () => {
  it('collapseAllCollections collapses top-level collections and all nested items', () => {
    const state = createMockState();
    const next = reducer(state, collapseAllCollections({ collectionUids: ['col-1', 'col-2'] }));
    expect(next.collections[0].collapsed).toBe(true);
    expect(next.collections[0].items[0].collapsed).toBe(true);
    expect(next.collections[0].items[0].items[0].collapsed).toBe(true);
    expect(next.collections[1].collapsed).toBe(true);
  });

  it('expandCollectionsToFolders expands top-level collections while keeping subfolders collapsed', () => {
    const state = createMockState();
    const next = reducer(state, expandCollectionsToFolders({ collectionUids: ['col-1', 'col-2'] }));
    expect(next.collections[0].collapsed).toBe(false);
    expect(next.collections[0].items[0].collapsed).toBe(true);
    expect(next.collections[0].items[0].items[0].collapsed).toBe(true);
    expect(next.collections[1].collapsed).toBe(false);
  });

  it('expandCollectionsToRequests expands collections and all nested folders while keeping requests collapsed', () => {
    const state = createMockState();
    const next = reducer(state, expandCollectionsToRequests({ collectionUids: ['col-1', 'col-2'] }));
    expect(next.collections[0].collapsed).toBe(false);
    expect(next.collections[0].items[0].collapsed).toBe(false);
    expect(next.collections[0].items[0].items[0].collapsed).toBe(false);
    expect(next.collections[0].items[0].items[0].items[0].collapsed).toBe(true);
    expect(next.collections[0].items[1].collapsed).toBe(true);
    expect(next.collections[1].collapsed).toBe(false);
  });
});

describe('collections slice watcher folder deduplication', () => {
  it('does not create duplicate folders when addFile arrives before addDirectory', () => {
    const rootPath = '/tmp/target-collection';
    const folderPath = '/tmp/target-collection/Orders API';
    let state = {
      collections: [
        {
          uid: 'col-1',
          name: 'Target',
          pathname: rootPath,
          items: []
        }
      ],
      tempDirectories: {}
    };

    // Request files arrive before addDir completes
    state = reducer(
      state,
      collectionAddFileEvent({
        file: {
          meta: { collectionUid: 'col-1', pathname: `${folderPath}/req1.bru`, name: 'req1.bru' },
          data: { uid: 'r1', name: 'Req 1', type: 'http-request', request: { method: 'GET', url: '' } }
        }
      })
    );
    state = reducer(
      state,
      collectionAddFileEvent({
        file: {
          meta: { collectionUid: 'col-1', pathname: `${folderPath}/req2.bru`, name: 'req2.bru' },
          data: { uid: 'r2', name: 'Req 2', type: 'http-request', request: { method: 'POST', url: '' } }
        }
      })
    );
    // Then addDir arrives with parsed folder.bru metadata
    state = reducer(
      state,
      collectionAddDirectoryEvent({
        dir: {
          meta: { collectionUid: 'col-1', pathname: folderPath, name: 'Orders API Display', uid: 'dir-uid-1', seq: 1 }
        }
      })
    );

    const folders = state.collections[0].items.filter((i) => i.type === 'folder');
    expect(folders).toHaveLength(1);
    expect(folders[0].filename).toBe('Orders API');
    expect(folders[0].name).toBe('Orders API Display');
    expect(folders[0].items).toHaveLength(2);

    // Deleting the folder via unlinkDir removes it cleanly
    state = reducer(
      state,
      collectionUnlinkDirectoryEvent({
        directory: {
          meta: { collectionUid: 'col-1', pathname: folderPath }
        }
      })
    );
    expect(state.collections[0].items).toHaveLength(0);
  });
});
