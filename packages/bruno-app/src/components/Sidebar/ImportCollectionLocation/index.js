import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import get from 'lodash/get';
import { DEFAULT_AUTH_PLACEMENT, DEFAULT_REQUEST_NAME_SOURCE } from '@usebruno/common';
import path from 'utils/common/path';
import { getWorkspaceCollections } from 'utils/collections';
import { browseDirectory } from 'providers/ReduxStore/slices/collections/actions';
import { postmanToBruno } from 'utils/importers/postman-collection';
import { convertInsomniaToBruno } from 'utils/importers/insomnia-collection';
import { convertOpenapiToBruno, isSwagger2Spec, buildOpenApiSyncBrunoConfig } from 'utils/importers/openapi-collection';
import { processBrunoCollection } from 'utils/importers/bruno-collection';
import { processOpenCollection } from 'utils/importers/opencollection';
import { convertWsdlToBruno } from 'utils/importers/wsdl-collection';
import { toastError } from 'utils/common/error';
import { addLog } from 'providers/ReduxStore/slices/logs';
import Portal from 'components/Portal';
import Modal from 'components/Modal';
import Help from 'components/Help';
import ToggleSwitch from 'components/ToggleSwitch';
import ImportSettingRow from 'components/Sidebar/ImportSettings/ImportSettingRow';
import FolderArrangementOption from 'components/Sidebar/ImportSettings/FolderArrangementOption';
import CheckForSpecUpdatesOption from 'components/Sidebar/ImportSettings/CheckForSpecUpdatesOption';
import ImportAdvancedSection from 'components/Sidebar/ImportSettings/ImportAdvancedSection';
import AuthPlacementOption from 'components/Sidebar/ImportSettings/AuthPlacementOption';
import RequestNameSourceOption from 'components/Sidebar/ImportSettings/RequestNameSourceOption';
import ImportOptionsMenu from 'components/Sidebar/ImportSettings/ImportOptionsMenu';
import { showImportIssuesToast } from 'components/Toast/ImportIssuesToast';
import { DEFAULT_COLLECTION_FORMAT } from 'utils/common/constants';

// Extract collection name from raw data
const getCollectionName = (format, rawData) => {
  if (!rawData) return 'Collection';

  switch (format) {
    case 'openapi':
      return rawData.info?.title || 'OpenAPI Collection';
    case 'postman':
      return rawData.info?.name || rawData.collection?.info?.name || rawData.name || 'Postman Collection';
    case 'insomnia':
      // For Insomnia v4 format, name is in the workspace resource
      if (rawData.resources && Array.isArray(rawData.resources)) {
        const workspace = rawData.resources.find((r) => r._type === 'workspace');
        if (workspace?.name) {
          return workspace.name;
        }
      }
      // Fallback to root name property
      return rawData.name || 'Insomnia Collection';
    case 'bruno':
      return rawData.name || 'Bruno Collection';
    case 'opencollection':
      return rawData.info?.name || 'OpenCollection';
    case 'wsdl':
      return 'WSDL Collection';
    case 'bruno-zip':
      return rawData.collectionName || 'Bruno Collection';
    default:
      return 'Collection';
  }
};

// Convert raw data to Bruno collection format
// Returns { collection, issues } where issues tracks items that were skipped or degraded
const convertCollection = async (format, rawData, { groupingType, collectionFormat, authPlacement, requestNameSource, preserveScripts, filePath } = {}) => {
  try {
    let collection;
    let issues = [];

    switch (format) {
      case 'openapi':
        collection = convertOpenapiToBruno(rawData, { groupBy: groupingType, collectionFormat, authPlacement, requestNameSource });
        break;
      case 'wsdl':
        collection = await convertWsdlToBruno(rawData, filePath);
        break;
      case 'postman': {
        const result = await postmanToBruno(rawData, { preserveScripts });
        collection = result.collection;
        issues = result.issues || [];
        break;
      }
      case 'insomnia':
        collection = convertInsomniaToBruno(rawData);
        break;
      case 'bruno':
        collection = await processBrunoCollection(rawData);
        break;
      case 'opencollection':
        collection = await processOpenCollection(rawData);
        break;
      case 'bruno-zip':
        // ZIP doesn't need conversion
        collection = rawData;
        break;
      default:
        throw new Error('Unknown collection format');
    }

    return { collection, issues };
  } catch (err) {
    console.error('Conversion error:', err);
    toastError(err, 'Failed to convert collection');
    throw err;
  }
};

const ImportCollectionLocation = ({ onClose, handleSubmit, rawData, format, sourceUrl, filePath, rawContent }) => {
  const inputRef = useRef();
  const dispatch = useDispatch();
  const [groupingType, setGroupingType] = useState('tags');
  const [collectionFormat, setCollectionFormat] = useState(DEFAULT_COLLECTION_FORMAT);
  const [showFileFormat, setShowFileFormat] = useState(false);
  const [enableCheckForSpecUpdates, setEnableCheckForSpecUpdates] = useState(false);
  const [authPlacement, setAuthPlacement] = useState(DEFAULT_AUTH_PLACEMENT);
  const [requestNameSource, setRequestNameSource] = useState(DEFAULT_REQUEST_NAME_SOURCE);
  const [preserveScripts, setPreserveScripts] = useState(false);
  const [importTargetMode, setImportTargetMode] = useState('new'); // 'new' | 'existing'
  const isOpenApi = format === 'openapi';
  const isPostman = format === 'postman';
  const isZipImport = format === 'bruno-zip';
  const isOpenApiFromUrl = isOpenApi && !!sourceUrl && !filePath;
  const isOpenApiFromFile = isOpenApi && !!filePath && !sourceUrl;
  const isSwagger2 = isOpenApi && isSwagger2Spec(rawData);
  const isExistingMode = !isZipImport && importTargetMode === 'existing';
  const showCheckForSpecUpdatesOption = (isOpenApiFromUrl || isOpenApiFromFile) && !isExistingMode;

  const { workspaces, activeWorkspaceUid } = useSelector((state) => state.workspaces);
  const allCollections = useSelector((state) => state.collections?.collections || []);
  const preferences = useSelector((state) => state.app.preferences);
  const activeWorkspace = workspaces.find((w) => w.uid === activeWorkspaceUid);
  const isDefaultWorkspace = !activeWorkspace || activeWorkspace.type === 'default';

  const workspaceCollections = useMemo(
    () => getWorkspaceCollections({ collections: allCollections, workspaces, activeWorkspace }).filter((c) => c && c.pathname),
    [allCollections, workspaces, activeWorkspace]
  );
  const [targetCollectionUid, setTargetCollectionUid] = useState(() => workspaceCollections[0]?.uid || '');

  useEffect(() => {
    if (!targetCollectionUid && workspaceCollections.length > 0) {
      setTargetCollectionUid(workspaceCollections[0].uid);
    }
  }, [targetCollectionUid, workspaceCollections]);

  const selectedTargetCollection = useMemo(
    () => workspaceCollections.find((c) => c.uid === targetCollectionUid) || null,
    [workspaceCollections, targetCollectionUid]
  );

  const defaultLocation = isDefaultWorkspace
    ? get(preferences, 'general.defaultLocation', '')
    : (activeWorkspace?.pathname ? path.join(activeWorkspace.pathname, 'collections') : '');

  const collectionName = getCollectionName(format, rawData);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      collectionLocation: defaultLocation
    },
    validationSchema: Yup.object({
      collectionLocation: isExistingMode
        ? Yup.string()
        : Yup.string()
            .min(1, 'must be at least 1 character')
            .max(500, 'must be 500 characters or less')
            .required('Location is required')
    }),
    onSubmit: async (values) => {
      if (isExistingMode && !selectedTargetCollection) {
        toastError(new Error('Please select a target collection'));
        return;
      }

      const effectiveFormat = isExistingMode ? (selectedTargetCollection.format || DEFAULT_COLLECTION_FORMAT) : collectionFormat;
      const { collection: convertedCollection, issues } = await convertCollection(format, rawData, { groupingType, collectionFormat: effectiveFormat, authPlacement, requestNameSource, preserveScripts, filePath });
      const options = {
        format: effectiveFormat,
        ...(isExistingMode
          ? {
              targetCollectionPath: selectedTargetCollection.pathname,
              targetCollectionUid: selectedTargetCollection.uid
            }
          : {})
      };

      if (showCheckForSpecUpdatesOption && enableCheckForSpecUpdates) {
        const syncSourceUrl = sourceUrl || filePath; // URL or absolute path (backend converts to relative)
        convertedCollection.brunoConfig = buildOpenApiSyncBrunoConfig(convertedCollection, { sourceUrl: syncSourceUrl, groupBy: groupingType, authPlacement, requestNameSource });
        options.rawOpenAPISpecs = { [convertedCollection.uid]: rawContent || rawData };
      }

      handleSubmit(convertedCollection, isExistingMode ? selectedTargetCollection.pathname : values.collectionLocation, options);

      if (issues && issues.length > 0) {
        // Show toast with copy/report actions
        showImportIssuesToast(issues);

        // Log each issue to Bruno's internal console
        const skipped = issues.filter((i) => i.severity === 'error').length;
        const warnings = issues.filter((i) => i.severity === 'warning').length;
        const parts = [];
        if (skipped > 0) parts.push(`skipped ${skipped} item(s)`);
        if (warnings > 0) parts.push(`${warnings} warning(s)`);
        const timestamp = new Date().toISOString();
        dispatch(addLog({ type: 'warn', args: [`Import: ${collectionName} — ${parts.join(', ')}`], timestamp }));
        issues.forEach((issue) => {
          const logType = issue.severity === 'error' ? 'error' : 'warn';
          const logArgs = [`[${issue.path}] ${issue.message}`];
          if (issue.sourceItem) logArgs.push(issue.sourceItem);
          dispatch(addLog({ type: logType, args: logArgs, timestamp }));
        });
      }
    }
  });

  const browse = () => {
    dispatch(browseDirectory())
      .then((dirPath) => {
        if (typeof dirPath === 'string' && dirPath.length > 0) {
          formik.setFieldValue('collectionLocation', dirPath);
        }
      })
      .catch((error) => {
        formik.setFieldValue('collectionLocation', '');
        console.error(error);
      });
  };

  useEffect(() => {
    if (inputRef && inputRef.current) {
      inputRef.current.focus();
    }
  }, [inputRef]);

  const onSubmit = async () => {
    if (isZipImport) {
      const errors = await formik.validateForm();
      if (Object.keys(errors).length > 0) {
        formik.setTouched({ collectionLocation: true });
        return;
      }
      const collectionLocation = formik.values.collectionLocation;
      handleSubmit(rawData, collectionLocation, { format: collectionFormat, isZipImport: true });
    } else {
      formik.handleSubmit();
    }
  };

  return (
    <Portal>
      <Modal
        size="md"
        title="Import Collection"
        confirmText="Import"
        handleConfirm={onSubmit}
        handleCancel={onClose}
        dataTestId="import-collection-location-modal"
        footerLeft={
          !isZipImport && !isExistingMode ? (
            <ImportOptionsMenu showFileFormat={showFileFormat} onToggleFileFormat={() => setShowFileFormat(!showFileFormat)} />
          ) : null
        }
      >
        <form className="bruno-form" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label htmlFor="collectionName" className="block font-medium">
              Name
            </label>
            <div className="mt-2">{collectionName}</div>

            {!isZipImport && (
              <div className="mt-4">
                <div className="font-medium mb-2">Import Target</div>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="importTargetMode"
                      value="new"
                      checked={!isExistingMode}
                      onChange={() => setImportTargetMode('new')}
                      className="mr-2"
                    />
                    <span>Create new collection</span>
                  </label>
                  <label className={`flex items-center ${workspaceCollections.length === 0 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input
                      type="radio"
                      name="importTargetMode"
                      value="existing"
                      checked={isExistingMode}
                      disabled={workspaceCollections.length === 0}
                      onChange={() => setImportTargetMode('existing')}
                      className="mr-2"
                      data-testid="import-target-existing-radio"
                    />
                    <span>Import into existing collection (as subfolder)</span>
                  </label>
                </div>
              </div>
            )}

            {isExistingMode ? (
              <div className="mt-4">
                <label htmlFor="target-collection-select" className="block font-medium">
                  Target Collection
                </label>
                <select
                  id="target-collection-select"
                  data-testid="import-target-collection-select"
                  className="block textbox mt-2 w-full"
                  value={targetCollectionUid}
                  onChange={(e) => setTargetCollectionUid(e.target.value)}
                >
                  {workspaceCollections.map((col) => (
                    <option key={col.uid} value={col.uid}>
                      {col.name} ({col.format || 'bru'})
                    </option>
                  ))}
                </select>
                <div className="text-xs text-muted mt-1.5">
                  Imported items will be added as a subfolder using the target collection&apos;s format. Environments will be merged automatically (renamed if duplicate).
                </div>
              </div>
            ) : (
              <>
                <label htmlFor="collectionLocation" className="font-medium mt-4 flex items-center">
                  Location
                  <Help>
                    <p>Bruno stores your collections on your computer's filesystem.</p>
                    <p className="mt-2">Choose the location where you want to store this collection.</p>
                  </Help>
                </label>
                <input
                  id="collection-location"
                  type="text"
                  name="collectionLocation"
                  className="block textbox mt-2 w-full cursor-pointer"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  value={formik.values.collectionLocation || ''}
                  onClick={browse}
                  onChange={(e) => {
                    formik.setFieldValue('collectionLocation', e.target.value);
                  }}
                />
                {formik.touched.collectionLocation && formik.errors.collectionLocation ? (
                  <div className="text-red-500">{formik.errors.collectionLocation}</div>
                ) : null}

                <div className="mt-1">
                  <span
                    data-testid="import-collection-browse-link"
                    className="text-link cursor-pointer hover:underline"
                    onClick={browse}
                  >
                    Browse
                  </span>
                </div>
              </>
            )}

            {showFileFormat && !isZipImport && !isExistingMode && (
              <div className="mt-4">
                <label htmlFor="format" className="flex items-center font-medium">
                  File Format
                  <Help width="300">
                    <p>Choose the file format for storing requests in this collection.</p>
                    <p className="mt-2">
                      <strong>OpenCollection (YAML):</strong> Industry-standard YAML format (.yml files)
                    </p>
                    <p className="mt-1">
                      <strong>BRU:</strong> Bruno's native file format (.bru files)
                    </p>
                  </Help>
                </label>
                <select
                  id="format"
                  name="format"
                  className="block textbox mt-2 w-full"
                  value={collectionFormat}
                  onChange={(e) => setCollectionFormat(e.target.value)}
                >
                  <option value="yml">OpenCollection (YAML)</option>
                  <option value="bru">BRU Format (.bru)</option>
                </select>
              </div>
            )}
          </div>

          {isOpenApi && <FolderArrangementOption className="mt-4" value={groupingType} onChange={setGroupingType} />}
          {showCheckForSpecUpdatesOption && (
            <CheckForSpecUpdatesOption
              className="mt-4"
              checked={!isSwagger2 && enableCheckForSpecUpdates}
              onChange={setEnableCheckForSpecUpdates}
              disabled={isSwagger2}
              showSwagger2Note={isSwagger2}
              testId="check-for-spec-updates-toggle"
            />
          )}
          {isOpenApi && (
            <ImportAdvancedSection>
              <RequestNameSourceOption value={requestNameSource} onChange={setRequestNameSource} />
              <AuthPlacementOption value={authPlacement} onChange={setAuthPlacement} />
            </ImportAdvancedSection>
          )}
          {isPostman && (
            <ImportAdvancedSection>
              <ImportSettingRow label="Preserve scripts" description="Import Postman scripts without translating them." isSwitch>
                <ToggleSwitch
                  isOn={preserveScripts}
                  handleToggle={() => setPreserveScripts(!preserveScripts)}
                  size="2xs"
                  data-testid="preserve-scripts-toggle"
                />
              </ImportSettingRow>
            </ImportAdvancedSection>
          )}
        </form>
      </Modal>
    </Portal>
  );
};

export default ImportCollectionLocation;
