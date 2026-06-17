// import React from 'react'
// import REKA_API_KEY from '../../Configuration/Configuration.js'
// import CLOUDINARY_UPLOAD_PRESET from '../../Configuration/Configuration.js'
// import CLOUDINARY_CLOUD_NAME from '../../Configuration/Configuration.js'
// import { db } from "../../../helpers/firebase.js";

// const SubmitReportPage = () => {
//   // Features
//   // 1. Take Picture or Upload Picture
//   // 2. Get Location
//   // 3. Send to Reka AI for analysis
//   // 3A. Reka AI analyzes the image and location to determine the type of issue (e.g., pothole, broken streetlight, graffiti) and its severity
//   // 4. See if there are similar reports in the area (Cross-reference with existing reports by Location and Image)
//   // 4A. If there are similar reports, show them to the user.
//   // If similar reports exist, the user can choose to:
//   // - Add to existing report (increase count and update severity if necessary)
//   // - Create new report (if the issue is different)
//   // 5. Submit Report to Firebase Database with the following information:
//   // - Image
//   // - Location
//   // - Issue Type (determined by Reka AI)
//   // - Severity (determined by Reka AI)
//   // - Status (default: open)


//   return (
//     <div>SubmitReportPageasdada</div>
//   )
// }

// export default SubmitReportPage

// import React, { useState, useEffect, useRef } from 'react';
// import { analyzeReportImage, formatIssueLabel } from '../../../helpers/rekaAI.js';
// import { uploadImageToCloudinary } from '../../../helpers/cloudinary.js';
// import {
//   findSimilarReports,
//   createReport,
//   addToExistingReport,
//   SEVERITY_RANK,
// } from './reportsService.js';
// // import './SubmitReportPage.css';

// function Step({ number, title, status, hint, children }) {
//   return (
//     <section className={`report-step report-step--${status}`}>
//       <div className="report-step-marker" aria-hidden="true">
//         {status === 'done' ? '✓' : number}
//       </div>
//       <div className="report-step-body">
//         <h2 className="report-step-title">{title}</h2>
//         {hint && <p className="report-step-hint">{hint}</p>}
//         {children}
//       </div>
//     </section>
//   );
// }

// function SeverityBadge({ severity }) {
//   return <span className={`report-badge report-badge--${severity}`}>{severity}</span>;
// }

// const SubmitReportPage = () => {
//   // --- Feature 1: photo ---
//   const [photoFile, setPhotoFile] = useState(null);
//   const [photoPreview, setPhotoPreview] = useState(null);
//   const cameraInputRef = useRef(null);
//   const galleryInputRef = useRef(null);

//   // --- Feature 2: location ---
//   const [location, setLocation] = useState(null);
//   const [locationStatus, setLocationStatus] = useState('idle'); // idle | loading | success | error
//   const [locationError, setLocationError] = useState('');

//   // --- Feature 3: Reka AI analysis ---
//   const [analysis, setAnalysis] = useState(null); // { issueType, severity, description }
//   const [analysisStatus, setAnalysisStatus] = useState('idle');
//   const [analysisError, setAnalysisError] = useState('');

//   // --- Feature 4: cross-reference similar reports ---
//   const [similarReports, setSimilarReports] = useState([]);
//   const [duplicateCheckStatus, setDuplicateCheckStatus] = useState('idle');
//   const [selectedReportId, setSelectedReportId] = useState(null); // null = "create new"

//   // --- Feature 5: submit ---
//   const [submitStatus, setSubmitStatus] = useState('idle');
//   const [submitError, setSubmitError] = useState('');
//   const [submittedReportId, setSubmittedReportId] = useState(null);
//   const [submittedIsNew, setSubmittedIsNew] = useState(true);

//   useEffect(() => {
//     return () => {
//       if (photoPreview) URL.revokeObjectURL(photoPreview);
//     };
//   }, [photoPreview]);

//   function resetDownstreamState() {
//     setAnalysis(null);
//     setAnalysisStatus('idle');
//     setAnalysisError('');
//     setSimilarReports([]);
//     setDuplicateCheckStatus('idle');
//     setSelectedReportId(null);
//   }

//   function handlePhotoSelected(file) {
//     if (!file) return;
//     setPhotoFile(file);
//     setPhotoPreview(URL.createObjectURL(file));
//     resetDownstreamState();
//   }

//   function handleGetLocation() {
//     if (!navigator.geolocation) {
//       setLocationStatus('error');
//       setLocationError('Location is not supported on this device.');
//       return;
//     }
//     setLocationStatus('loading');
//     setLocationError('');
//     navigator.geolocation.getCurrentPosition(
//       (position) => {
//         setLocation({
//           lat: position.coords.latitude,
//           lng: position.coords.longitude,
//         });
//         setLocationStatus('success');
//       },
//       (err) => {
//         setLocationStatus('error');
//         setLocationError(
//           err.code === 1
//             ? 'Location permission was denied. Enable it in your browser settings and try again.'
//             : 'Could not get your location. Try again.'
//         );
//       },
//       { enableHighAccuracy: true, timeout: 10000 }
//     );
//   }

//   async function handleAnalyze() {
//     if (!photoFile || !location) return;
//     setAnalysisStatus('loading');
//     setAnalysisError('');
//     setAnalysis(null);
//     setSimilarReports([]);
//     setSelectedReportId(null);

//     try {
//       const result = await analyzeReportImage(photoFile, location);
//       setAnalysis(result);
//       setAnalysisStatus('success');

//       setDuplicateCheckStatus('loading');
//       try {
//         const matches = await findSimilarReports({
//           issueType: result.issueType,
//           lat: location.lat,
//           lng: location.lng,
//         });
//         setSimilarReports(matches);
//         setDuplicateCheckStatus('success');
//       } catch {
//         // Duplicate check failing shouldn't block submitting a new report.
//         setDuplicateCheckStatus('error');
//       }
//     } catch (err) {
//       setAnalysisStatus('error');
//       setAnalysisError(err.message || 'Analysis failed. Please try again.');
//     }
//   }

//   async function handleSubmit() {
//     if (!photoFile || !location || !analysis) return;
//     setSubmitStatus('submitting');
//     setSubmitError('');

//     try {
//       if (selectedReportId) {
//         const existing = similarReports.find((r) => r.id === selectedReportId);
//         const resolvedSeverity =
//           existing && SEVERITY_RANK[analysis.severity] > SEVERITY_RANK[existing.severity]
//             ? analysis.severity
//             : existing?.severity || analysis.severity;

//         await addToExistingReport(selectedReportId, resolvedSeverity);
//         setSubmittedReportId(selectedReportId);
//         setSubmittedIsNew(false);
//       } else {
//         const imageUrl = await uploadImageToCloudinary(photoFile);
//         const newId = await createReport({
//           imageUrl,
//           lat: location.lat,
//           lng: location.lng,
//           issueType: analysis.issueType,
//           severity: analysis.severity,
//           description: analysis.description,
//         });
//         setSubmittedReportId(newId);
//         setSubmittedIsNew(true);
//       }
//       setSubmitStatus('success');
//     } catch (err) {
//       setSubmitStatus('error');
//       setSubmitError(err.message || 'Could not submit the report. Please try again.');
//     }
//   }

//   function handleReset() {
//     setPhotoFile(null);
//     setPhotoPreview(null);
//     setLocation(null);
//     setLocationStatus('idle');
//     setLocationError('');
//     resetDownstreamState();
//     setSubmitStatus('idle');
//     setSubmitError('');
//     setSubmittedReportId(null);
//   }

//   // --- step gating ---
//   const locationStepStatus = !photoFile ? 'pending' : location ? 'done' : 'active';
//   const analyzeStepStatus = !(photoFile && location)
//     ? 'pending'
//     : analysis
//     ? 'done'
//     : 'active';
//   const submitStepStatus = !analysis ? 'pending' : submitStatus === 'success' ? 'done' : 'active';

//   if (submitStatus === 'success') {
//     return (
//       <div className="report-page">
//         <div className="report-shell report-confirm">
//           <div className="report-confirm-mark" aria-hidden="true">✓</div>
//           <h1 className="report-heading" style={{ marginBottom: 8 }}>
//             {submittedIsNew ? 'Report submitted' : 'Added to existing report'}
//           </h1>
//           <p className="report-step-hint">
//             {submittedIsNew
//               ? "Thanks — your report is now open and visible to the city."
//               : 'Your photo confirmed an issue others already reported. Its priority has been updated.'}
//           </p>
//           <p className="report-ticket-id" style={{ margin: '16px 0 28px' }}>
//             REPORT ID: {submittedReportId}
//           </p>
//           <button className="report-btn report-btn--primary" onClick={handleReset}>
//             Report another issue
//           </button>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="report-page">
//       <div className="report-shell">
//         <p className="report-eyebrow">Civic Report</p>
//         <h1 className="report-heading">Report a street issue</h1>

//         {/* Feature 1: Take or upload a picture */}
//         <Step number={1} title="Add a photo" status={photoFile ? 'done' : 'active'}>
//           {photoPreview && (
//             <img src={photoPreview} alt="Selected report photo" className="report-photo-preview" />
//           )}
//           <div className="report-btn-row">
//             <button className="report-btn" onClick={() => cameraInputRef.current?.click()}>
//               {photoFile ? 'Retake photo' : 'Take photo'}
//             </button>
//             <button className="report-btn report-btn--ghost" onClick={() => galleryInputRef.current?.click()}>
//               Choose from gallery
//             </button>
//           </div>
//           <input
//             ref={cameraInputRef}
//             type="file"
//             accept="image/*"
//             capture="environment"
//             className="report-visually-hidden"
//             onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
//           />
//           <input
//             ref={galleryInputRef}
//             type="file"
//             accept="image/*"
//             className="report-visually-hidden"
//             onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
//           />
//         </Step>

//         {/* Feature 2: Get location */}
//         <Step
//           number={2}
//           title="Confirm location"
//           status={locationStepStatus}
//           hint={locationStepStatus === 'pending' ? 'Add a photo first.' : undefined}
//         >
//           {location ? (
//             <p className="report-coords">
//               {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
//             </p>
//           ) : (
//             <button
//               className="report-btn"
//               onClick={handleGetLocation}
//               disabled={locationStepStatus === 'pending' || locationStatus === 'loading'}
//             >
//               {locationStatus === 'loading' ? 'Getting location…' : 'Use my current location'}
//             </button>
//           )}
//           {locationStatus === 'error' && (
//             <p className="report-status-text report-status-text--error">{locationError}</p>
//           )}
//           {location && (
//             <div className="report-btn-row" style={{ marginTop: 10 }}>
//               <button className="report-btn report-btn--ghost" onClick={handleGetLocation}>
//                 Update location
//               </button>
//             </div>
//           )}
//         </Step>

//         {/* Feature 3: Reka AI analysis */}
//         <Step
//           number={3}
//           title="Analyze with AI"
//           status={analyzeStepStatus}
//           hint={analyzeStepStatus === 'pending' ? 'Add a photo and location first.' : undefined}
//         >
//           {!analysis && (
//             <button
//               className="report-btn report-btn--primary"
//               onClick={handleAnalyze}
//               disabled={analyzeStepStatus === 'pending' || analysisStatus === 'loading'}
//             >
//               {analysisStatus === 'loading' ? 'Analyzing photo…' : 'Analyze photo'}
//             </button>
//           )}
//           {analysisStatus === 'loading' && (
//             <p className="report-status-text report-status-text--loading">
//               Reka AI is reading the photo
//             </p>
//           )}
//           {analysisStatus === 'error' && (
//             <p className="report-status-text report-status-text--error">{analysisError}</p>
//           )}
//           {analysis && (
//             <>
//               <div className="report-ticket">
//                 <div className="report-ticket-row">
//                   <div>
//                     <p className="report-ticket-issue">{formatIssueLabel(analysis.issueType)}</p>
//                     <p className="report-ticket-desc">{analysis.description}</p>
//                   </div>
//                   <SeverityBadge severity={analysis.severity} />
//                 </div>
//               </div>
//               <div className="report-btn-row" style={{ marginTop: 10 }}>
//                 <button className="report-btn report-btn--ghost" onClick={handleAnalyze}>
//                   Re-analyze
//                 </button>
//               </div>
//             </>
//           )}
//         </Step>

//         {/* Feature 4: Cross-reference similar reports */}
//         {analysis && (
//           <Step number={4} title="Check for nearby reports" status="active">
//             {duplicateCheckStatus === 'loading' && (
//               <p className="report-status-text report-status-text--loading">
//                 Checking for similar reports nearby
//               </p>
//             )}
//             {duplicateCheckStatus === 'error' && (
//               <p className="report-status-text report-status-text--error">
//                 Couldn't check for duplicates — you can still submit a new report.
//               </p>
//             )}
//             {duplicateCheckStatus === 'success' && similarReports.length === 0 && (
//               <p className="report-step-hint">No similar reports nearby — this will be a new report.</p>
//             )}
//             {duplicateCheckStatus === 'success' && similarReports.length > 0 && (
//               <>
//                 <p className="report-step-hint">
//                   {similarReports.length} similar report{similarReports.length > 1 ? 's' : ''} found nearby. Add yours to one, or file a new report.
//                 </p>
//                 {similarReports.map((report) => (
//                   <button
//                     key={report.id}
//                     className={`report-radio-card ${
//                       selectedReportId === report.id ? 'report-radio-card--selected' : ''
//                     }`}
//                     onClick={() =>
//                       setSelectedReportId(selectedReportId === report.id ? null : report.id)
//                     }
//                   >
//                     {report.imageUrl && (
//                       <img src={report.imageUrl} alt="" className="report-radio-thumb" />
//                     )}
//                     <span className="report-radio-meta">
//                       <p className="report-radio-title">
//                         {formatIssueLabel(report.issueType)} · {report.distanceMeters}m away
//                       </p>
//                       <p className="report-radio-sub">
//                         {report.count} report{report.count > 1 ? 's' : ''} so far · {report.severity} severity
//                       </p>
//                     </span>
//                     {selectedReportId === report.id && <span aria-hidden="true">✓</span>}
//                   </button>
//                 ))}
//               </>
//             )}
//           </Step>
//         )}

//         {/* Feature 5: Submit */}
//         <Step number={analysis ? 5 : 4} title="Submit" status={submitStepStatus}>
//           {submitStepStatus === 'pending' && (
//             <p className="report-step-hint">Analyze the photo first.</p>
//           )}
//           {submitStepStatus !== 'pending' && (
//             <button
//               className="report-btn report-btn--primary"
//               onClick={handleSubmit}
//               disabled={submitStatus === 'submitting'}
//             >
//               {submitStatus === 'submitting'
//                 ? 'Submitting…'
//                 : selectedReportId
//                 ? 'Add my report to this'
//                 : 'Submit new report'}
//             </button>
//           )}
//           {submitStatus === 'error' && (
//             <p className="report-status-text report-status-text--error">{submitError}</p>
//           )}
//         </Step>
//       </div>
//     </div>
//   );
// };

// export default SubmitReportPage;


import React, { useState, useEffect, useRef } from 'react';
import { analyzeReportImage, formatIssueLabel } from '../../../helpers/rekaAI.js';
import { uploadImageToCloudinary } from '../../../helpers/cloudinary.js';
import {
  findSimilarReports,
  createReport,
  mergeIntoReport,
  SEVERITY_RANK,
} from './reportsService.js';
import {
  createAddressAutocompleteElement,
  resolvePlacePrediction,
  reverseGeocode,
} from './googleMaps.js';
// import './SubmitReportPage.css';

function Step({ number, title, status, hint, children }) {
  return (
    <section className={`report-step report-step--${status}`}>
      <div className="report-step-marker" aria-hidden="true">
        {status === 'done' ? '✓' : number}
      </div>
      <div className="report-step-body">
        <h2 className="report-step-title">{title}</h2>
        {hint && <p className="report-step-hint">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

function SeverityBadge({ severity }) {
  return <span className={`report-badge report-badge--${severity}`}>{severity}</span>;
}

const SubmitReportPage = () => {
  // --- photo ---
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  // --- location ---
  const [locationMethod, setLocationMethod] = useState('search'); // 'search' | 'gps'
  const [location, setLocation] = useState(null); // { lat, lng, address }
  const [locationStatus, setLocationStatus] = useState('idle'); // idle | loading | success | error
  const [locationError, setLocationError] = useState('');
  const [mapsError, setMapsError] = useState('');
  const addressContainerRef = useRef(null);

  // --- upload -> analyze -> cross-reference pipeline ---
  const [pipelineStatus, setPipelineStatus] = useState('idle');
  // idle | uploading | analyzing | checking | awaiting_confirmation | finalizing | success | error
  const [pipelineError, setPipelineError] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState(null);
  const [analysis, setAnalysis] = useState(null); // { issueType, severity, description }
  const [candidateMatches, setCandidateMatches] = useState([]);
  const [result, setResult] = useState(null); // { reportId, isNew, count }

  // Clean up the local photo preview URL when it's replaced or unmounted.
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  // Set up Google's address-search element once on mount. It renders its
  // own input + dropdown, so we just give it a container to live in and
  // listen for selections.
  useEffect(() => {
    let cancelled = false;
    let element;
    let onSelect;

    (async () => {
      try {
        element = await createAddressAutocompleteElement();
        if (cancelled) return;
        onSelect = async (event) => {
          try {
            const resolved = await resolvePlacePrediction(event.placePrediction);
            setLocation(resolved);
            setLocationStatus('success');
            setLocationError('');
          } catch {
            setLocationStatus('error');
            setLocationError('Could not resolve that address. Try selecting a suggestion from the list.');
          }
        };
        element.addEventListener('gmp-select', onSelect);
        addressContainerRef.current?.appendChild(element);
      } catch (err) {
        setMapsError(err.message || 'Could not load address search.');
      }
    })();

    return () => {
      cancelled = true;
      if (element && onSelect) element.removeEventListener('gmp-select', onSelect);
      element?.remove();
    };
  }, []);

  function resetPipelineState() {
    setPipelineStatus('idle');
    setPipelineError('');
    setUploadedImageUrl(null);
    setAnalysis(null);
    setCandidateMatches([]);
    setResult(null);
  }

  function handlePhotoSelected(file) {
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    resetPipelineState();
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setLocationStatus('error');
      setLocationError('Location is not supported on this device.');
      return;
    }
    setLocationStatus('loading');
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        let address = null;
        try {
          address = await reverseGeocode(lat, lng);
        } catch {
          // Non-fatal — we still have coordinates to file the report with.
        }
        setLocation({ lat, lng, address });
        setLocationStatus('success');
      },
      (err) => {
        setLocationStatus('error');
        setLocationError(
          err.code === 1
            ? 'Location permission was denied. Enable it in your browser settings and try again.'
            : 'Could not get your location. Try again.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function finalizeNewReport(imageUrl, analysisResult) {
    setPipelineStatus('finalizing');
    try {
      const id = await createReport({
        imageUrl,
        lat: location.lat,
        lng: location.lng,
        address: location.address,
        issueType: analysisResult.issueType,
        severity: analysisResult.severity,
        description: analysisResult.description,
      });
      setResult({ reportId: id, isNew: true, count: 1 });
      setPipelineStatus('success');
    } catch (err) {
      setPipelineStatus('error');
      setPipelineError(err.message || 'Could not submit the report. Please try again.');
    }
  }

  async function handleStartPipeline() {
    if (!photoFile || !location) return;
    setPipelineError('');
    setPipelineStatus('uploading');

    try {
      const url = await uploadImageToCloudinary(photoFile);
      setUploadedImageUrl(url);

      setPipelineStatus('analyzing');
      const analysisResult = await analyzeReportImage(url, location);
      setAnalysis(analysisResult);

      setPipelineStatus('checking');
      const matches = await findSimilarReports({
        issueType: analysisResult.issueType,
        lat: location.lat,
        lng: location.lng,
      });

      if (matches.length > 0) {
        setCandidateMatches(matches);
        setPipelineStatus('awaiting_confirmation');
      } else {
        await finalizeNewReport(url, analysisResult);
      }
    } catch (err) {
      setPipelineStatus('error');
      setPipelineError(err.message || 'Something went wrong. Please try again.');
    }
  }

  async function handleConfirmSameEvent() {
    const topMatch = candidateMatches[0];
    if (!topMatch || !uploadedImageUrl || !analysis) return;
    setPipelineStatus('finalizing');
    try {
      const resolvedSeverity =
        SEVERITY_RANK[analysis.severity] > SEVERITY_RANK[topMatch.severity]
          ? analysis.severity
          : topMatch.severity;
      await mergeIntoReport(topMatch.id, { imageUrl: uploadedImageUrl, severity: resolvedSeverity });
      setResult({ reportId: topMatch.id, isNew: false, count: (topMatch.count || 1) + 1 });
      setPipelineStatus('success');
    } catch (err) {
      setPipelineStatus('error');
      setPipelineError(err.message || 'Could not merge with the existing report. Please try again.');
    }
  }

  function handleConfirmDifferentEvent() {
    finalizeNewReport(uploadedImageUrl, analysis);
  }

  function handleReset() {
    setPhotoFile(null);
    setPhotoPreview(null);
    setLocation(null);
    setLocationStatus('idle');
    setLocationError('');
    resetPipelineState();
  }

  // --- step gating ---
  const locationStepStatus = !photoFile ? 'pending' : location ? 'done' : 'active';
  const pipelineStepStatus = !(photoFile && location)
    ? 'pending'
    : pipelineStatus === 'success'
    ? 'done'
    : 'active';
  const isPipelineBusy = ['uploading', 'analyzing', 'checking', 'finalizing'].includes(pipelineStatus);

  if (pipelineStatus === 'success' && result) {
    return (
      <div className="report-page">
        <div className="report-shell report-confirm">
          <div className="report-confirm-mark" aria-hidden="true">✓</div>
          <h1 className="report-heading" style={{ marginBottom: 8 }}>
            {result.isNew ? 'Report submitted' : 'Added to existing report'}
          </h1>
          <p className="report-step-hint">
            {result.isNew
              ? 'Thanks — your report is now open and visible to the city.'
              : `Your photo confirmed an issue others already reported. It now has ${result.count} reports.`}
          </p>
          <p className="report-ticket-id" style={{ margin: '16px 0 28px' }}>
            REPORT ID: {result.reportId}
          </p>
          <button className="report-btn report-btn--primary" onClick={handleReset}>
            Report another issue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="report-page">
      <div className="report-shell">
        <p className="report-eyebrow">Civic Report</p>
        <h1 className="report-heading">Report a street issue</h1>

        {/* Photo */}
        <Step number={1} title="Add a photo" status={photoFile ? 'done' : 'active'}>
          {photoPreview && (
            <img src={photoPreview} alt="Selected report photo" className="report-photo-preview" />
          )}
          <div className="report-btn-row">
            <button className="report-btn" onClick={() => cameraInputRef.current?.click()}>
              {photoFile ? 'Retake photo' : 'Take photo'}
            </button>
            <button className="report-btn report-btn--ghost" onClick={() => galleryInputRef.current?.click()}>
              Upload photo
            </button>
          </div>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="report-visually-hidden"
            onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            className="report-visually-hidden"
            onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
          />
        </Step>

        {/* Location */}
        <Step
          number={2}
          title="Enter the location"
          status={locationStepStatus}
          hint={locationStepStatus === 'pending' ? 'Add a photo first.' : undefined}
        >
          {locationStepStatus !== 'pending' && (
            <>
              <div className="report-tabs">
                <button
                  className={`report-tab ${locationMethod === 'search' ? 'report-tab--active' : ''}`}
                  onClick={() => setLocationMethod('search')}
                >
                  Search address
                </button>
                <button
                  className={`report-tab ${locationMethod === 'gps' ? 'report-tab--active' : ''}`}
                  onClick={() => setLocationMethod('gps')}
                >
                  Use GPS
                </button>
              </div>

              <div style={{ display: locationMethod === 'search' ? 'block' : 'none' }}>
                <div ref={addressContainerRef} className="report-address-box" />
                {mapsError && (
                  <p className="report-status-text report-status-text--error">{mapsError}</p>
                )}
              </div>

              {locationMethod === 'gps' && (
                <button
                  className="report-btn"
                  onClick={handleUseGps}
                  disabled={locationStatus === 'loading'}
                >
                  {locationStatus === 'loading' ? 'Getting location…' : 'Use my GPS location'}
                </button>
              )}

              {locationStatus === 'error' && (
                <p className="report-status-text report-status-text--error">{locationError}</p>
              )}

              {location && (
                <p className="report-coords" style={{ marginTop: 10 }}>
                  {location.address || `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`}
                </p>
              )}
            </>
          )}
        </Step>

        {/* Upload, analyze, cross-reference */}
        <Step
          number={3}
          title="Upload & analyze"
          status={pipelineStepStatus}
          hint={pipelineStepStatus === 'pending' ? 'Add a photo and location first.' : undefined}
        >
          {pipelineStatus === 'idle' && pipelineStepStatus !== 'pending' && (
            <button className="report-btn report-btn--primary" onClick={handleStartPipeline}>
              Upload & analyze photo
            </button>
          )}

          {pipelineStatus === 'uploading' && (
            <p className="report-status-text report-status-text--loading">Uploading photo to Cloudinary</p>
          )}
          {pipelineStatus === 'analyzing' && (
            <p className="report-status-text report-status-text--loading">Reka AI is reading the photo</p>
          )}
          {pipelineStatus === 'checking' && (
            <p className="report-status-text report-status-text--loading">
              Checking for similar reports nearby
            </p>
          )}
          {pipelineStatus === 'finalizing' && (
            <p className="report-status-text report-status-text--loading">Saving report</p>
          )}

          {pipelineStatus === 'error' && (
            <>
              <p className="report-status-text report-status-text--error">{pipelineError}</p>
              <button className="report-btn report-btn--ghost" onClick={handleStartPipeline} style={{ marginTop: 8 }}>
                Try again
              </button>
            </>
          )}

          {pipelineStatus === 'awaiting_confirmation' && analysis && candidateMatches[0] && (
            <>
              <div className="report-ticket" style={{ marginBottom: 14 }}>
                <div className="report-ticket-row">
                  <div>
                    <p className="report-ticket-issue">{formatIssueLabel(analysis.issueType)}</p>
                    <p className="report-ticket-desc">{analysis.description}</p>
                  </div>
                  <SeverityBadge severity={analysis.severity} />
                </div>
              </div>

              <p className="report-step-hint">
                A similar report was already filed {candidateMatches[0].distanceMeters}m away
                {candidateMatches.length > 1 ? ` (and ${candidateMatches.length - 1} other${candidateMatches.length > 2 ? 's' : ''} nearby)` : ''}:
              </p>

              <div className="report-match-card">
                {candidateMatches[0].images?.[0] && (
                  <img src={candidateMatches[0].images[0]} alt="" className="report-radio-thumb" />
                )}
                <span className="report-radio-meta">
                  <p className="report-radio-title">{formatIssueLabel(candidateMatches[0].issueType)}</p>
                  <p className="report-radio-sub">
                    {candidateMatches[0].count} report{candidateMatches[0].count > 1 ? 's' : ''} so far ·{' '}
                    {candidateMatches[0].severity} severity
                  </p>
                </span>
              </div>

              <p className="report-step-hint" style={{ marginTop: 12, fontWeight: 600 }}>
                Is this the same issue you're reporting?
              </p>
              <div className="report-btn-row">
                <button className="report-btn report-btn--primary" onClick={handleConfirmSameEvent}>
                  Yes, same issue
                </button>
                <button className="report-btn report-btn--ghost" onClick={handleConfirmDifferentEvent}>
                  No, different issue
                </button>
              </div>
            </>
          )}

          {isPipelineBusy && (
            <p className="report-step-hint" style={{ marginTop: 8 }}>This won't take long.</p>
          )}
        </Step>
      </div>
    </div>
  );
};

export default SubmitReportPage;