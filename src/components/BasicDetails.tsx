import React, { useState, useEffect } from 'react';
import { User, Save, CheckCircle, Upload, Trash2, ChevronLeft } from 'lucide-react';

export interface SavedBasicDetails {
  studentName: string;
  motherName: string;
  fatherName: string;
  occupation: string;
  studentPhoto: string;
}

export const autofillFormFields = (
  savedDetails: SavedBasicDetails,
  currentFormData: Record<string, any>,
  setFormData: (data: any) => void
) => {
  const updatedData = { ...currentFormData };
  let filledAny = false;

  const keyMappings: Record<string, string[]> = {
    studentName: ['studentname', 'student_name', 'name', 'fullname', 'full_name', 'student'],
    motherName: ['mothername', 'mother_name', 'mname', 'mother'],
    fatherName: ['fathername', 'father_name', 'fname', 'father'],
    occupation: ['occupation', 'job', 'profession', 'work'],
    studentPhoto: ['studentphoto', 'student_photo', 'photo', 'image', 'avatar'],
  };

  Object.entries(keyMappings).forEach(([savedKey, formKeys]) => {
    const savedVal = savedDetails[savedKey as keyof SavedBasicDetails];
    if (!savedVal) return;

    const matchingFormKey = Object.keys(currentFormData).find((key) =>
      formKeys.includes(key.toLowerCase())
    );

    if (matchingFormKey && !currentFormData[matchingFormKey]) {
      updatedData[matchingFormKey] = savedVal;
      filledAny = true;
    }
  });

  if (filledAny) {
    setFormData(updatedData);
  }
  return filledAny;
};

export const AutofillButton: React.FC<{
  formData: Record<string, any>;
  setFormData: (data: any) => void;
  onSuccess?: () => void;
}> = ({ formData, setFormData, onSuccess }) => {
  const handleAutofill = () => {
    const saved = localStorage.getItem('antigravity_basic_details');
    if (!saved) {
      alert('No basic details saved yet. Configure them in Basic Details.');
      return;
    }
    const savedDetails = JSON.parse(saved);
    const success = autofillFormFields(savedDetails, formData, setFormData);
    if (success && onSuccess) {
      onSuccess();
    }
  };

  return (
    <button
      type="button"
      onClick={handleAutofill}
      className="px-4 py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
    >
      <span>Autofill Basic Details</span>
    </button>
  );
};

interface BasicDetailsProps {
  darkMode: boolean;
  onBackToHome: () => void;
}

export const BasicDetails: React.FC<BasicDetailsProps> = ({ onBackToHome }) => {
  const [details, setDetails] = useState<SavedBasicDetails>({
    studentName: '',
    motherName: '',
    fatherName: '',
    occupation: '',
    studentPhoto: '',
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('antigravity_basic_details');
    if (saved) {
      try {
        setDetails(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('antigravity_basic_details', JSON.stringify(details));
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDetails((prev) => ({ ...prev, studentPhoto: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setDetails((prev) => ({ ...prev, studentPhoto: '' }));
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-[#101112] text-[#E8E5DE] overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 px-6 border-b border-[#2B2E31] bg-[#101112] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <User className="w-4 h-4 text-[#C5A46D]" />
          <h2 className="text-sm font-semibold tracking-tight text-[#E8E5DE]">Basic Details</h2>
        </div>

        <button
          onClick={onBackToHome}
          className="px-3.5 py-1.5 border border-[#2B2E31] hover:border-[#C5A46D] text-xs font-medium text-[#A3A3A3] hover:text-[#E8E5DE] transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Back to Notes
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-6 md:p-10">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <h3 className="text-base font-semibold text-[#E8E5DE]">Profile Credentials</h3>
            <p className="text-xs text-[#A3A3A3] mt-1">
              Manage profile credentials for Strata's one-click form autofill system.
            </p>
          </div>

          <form onSubmit={handleSave} className="bg-[#1C1E20] border border-[#2B2E31] p-6 space-y-6">
            {/* Photo Upload */}
            <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-[#101112] border border-[#2B2E31]">
              <div className="w-20 h-20 bg-[#1C1E20] border border-[#3A3E42] overflow-hidden flex items-center justify-center shrink-0">
                {details.studentPhoto ? (
                  <img src={details.studentPhoto} alt="Profile preview" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-7 h-7 text-[#6E7175]" />
                )}
              </div>

              <div className="space-y-2 text-center sm:text-left flex-1">
                <h4 className="text-xs font-semibold text-[#E8E5DE] uppercase tracking-wider">Profile Photo</h4>
                <p className="text-[11px] text-[#A3A3A3]">
                  Upload an image to link with autofill data (PNG, JPG).
                </p>
                <div className="flex gap-2 justify-center sm:justify-start">
                  <label className="px-3.5 py-1.5 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3 h-3" /> Select Photo
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  {details.studentPhoto && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="px-3.5 py-1.5 border border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] hover:border-[#C5A46D] text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Full Name</label>
              <input
                type="text"
                value={details.studentName}
                onChange={(e) => setDetails({ ...details, studentName: e.target.value })}
                placeholder="Jane Doe"
                className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-sm outline-none text-[#E8E5DE] placeholder:text-[#6E7175]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Mother's Name</label>
                <input
                  type="text"
                  value={details.motherName}
                  onChange={(e) => setDetails({ ...details, motherName: e.target.value })}
                  placeholder="Mary Doe"
                  className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-sm outline-none text-[#E8E5DE] placeholder:text-[#6E7175]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Father's Name</label>
                <input
                  type="text"
                  value={details.fatherName}
                  onChange={(e) => setDetails({ ...details, fatherName: e.target.value })}
                  placeholder="Robert Doe"
                  className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-sm outline-none text-[#E8E5DE] placeholder:text-[#6E7175]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">Occupation</label>
              <input
                type="text"
                value={details.occupation}
                onChange={(e) => setDetails({ ...details, occupation: e.target.value })}
                placeholder="Software Engineer"
                className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-sm outline-none text-[#E8E5DE] placeholder:text-[#6E7175]"
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#2B2E31]">
              <div>
                {savedNotice && (
                  <span className="text-[#C5A46D] text-xs font-medium flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5" /> Details saved locally.
                  </span>
                )}
              </div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Details
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
