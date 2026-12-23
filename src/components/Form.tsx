interface SearchProps {
    value: string;
    invalid: boolean;
    onSearch: (city: string) => void;
    onChange: (value: string) => void;
}

export default function Form({value, invalid, onSearch, onChange}: SearchProps) {
    return (
        <form role="search" onSubmit={event => {
            event.preventDefault();
            onSearch(value);
        }}>
            <label htmlFor="city">Search by city</label>
            <div className="search-row">
                <input name="city" id="city" type="search" placeholder="City name"
                    value={value} maxLength={100} dir="auto"
                    onChange={event => onChange(event.target.value)}
                    aria-invalid={invalid} aria-describedby={invalid ? 'input-error' : undefined}/>
                <button type="submit">Search</button>
            </div>
            {invalid && <p id="input-error" role="alert">Enter at least two characters.</p>}
        </form>
    );
}
