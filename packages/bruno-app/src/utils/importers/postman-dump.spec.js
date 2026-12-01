import { isPostmanDump, postmanDumpToV21Collections } from './postman-dump';

describe('postman-dump raw body JSON detection', () => {
  const makeDump = (requestOverrides) => ({
    version: 1,
    collections: [
      {
        id: 'col-1',
        name: 'Test Collection',
        order: ['req-1'],
        folders: [],
        requests: [
          {
            id: 'req-1',
            name: 'Create Item',
            url: 'https://api.example.com/items',
            method: 'POST',
            headers: '',
            dataMode: 'raw',
            ...requestOverrides
          }
        ]
      }
    ]
  });

  it('detects json from Postman v1 dataOptions.raw.language even without Content-Type header', () => {
    const dump = makeDump({
      rawModeData: '{"name": "demo"}',
      dataOptions: { raw: { language: 'json' } }
    });
    expect(isPostmanDump(dump)).toBe(true);
    const [col] = postmanDumpToV21Collections(dump);
    expect(col.item[0].request.body.options.raw.language).toBe('json');
  });

  it('sniffs json body with Postman {{var}} placeholders when header and dataOptions are missing', () => {
    const dump = makeDump({
      rawModeData: '{\n  "id": {{userId}},\n  "name": "{{userName}}"\n}'
    });
    const [col] = postmanDumpToV21Collections(dump);
    expect(col.item[0].request.body.options.raw.language).toBe('json');
  });

  it('keeps plain text body as text', () => {
    const dump = makeDump({
      rawModeData: 'hello plain text body'
    });
    const [col] = postmanDumpToV21Collections(dump);
    expect(col.item[0].request.body.options.raw.language).toBe('text');
  });
});
