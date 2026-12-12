let db = null;
let woord = null;
let correctanswer = null;
let stem = "v1"
let voorlezen = false;

const sqlPromise = initSqlJs({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/${file}`
    });


document.addEventListener("DOMContentLoaded", startup);

async function startup() {
    
    try {
        // output.textContent = "Loading woordjes.db...";
        const cacheBuster = `?cacheBuster=${Date.now()}`;
        const [SQL, response] = await Promise.all([
            sqlPromise,
            fetch(`./woordjes.db${cacheBuster}`)
        ]);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status} while fetching woordjes.db`);
        }

        if (db) db.close();
        const bytes = new Uint8Array(await response.arrayBuffer());
        db = new SQL.Database(bytes);
    } catch (err) {
        console.error(err);
    }

  await nieuwwoord();
}

function lowerlevelchange () {
        document.querySelector("#text").innerHTML = "You selected " + document.getElementById("lowerlevel").value + "!";
};
function upperlevelchange () {
        document.querySelector("#text2").innerHTML = "You selected " + document.getElementById("upperlevel").value + "!";
};

function playAudio(audio){
    return new Promise(res=>{
      audio.play()
      audio.onended = res
    })
}

function sleep(milliseconds) {
  var start = new Date().getTime();
  for (var i = 0; i < 1e7; i++) {
    if ((new Date().getTime() - start) > milliseconds){
      break;
    }
  }
}

async function leesvoorperletter() {
    // Todo: Make sure this can only be called once at a time.
    if (!voorlezen) {
      voorlezen = true;
      const randomWoord = woord[1];

      for (let i = 0; i < randomWoord.length; i++) {
          const letter = randomWoord.charAt(i);
          klank = db.exec(`SELECT * FROM klanken WHERE klank='${letter}'`)[0].values[0];
          audiopath = db.exec(`SELECT * FROM klankpaths WHERE klankref=${klank[0]} AND stem='${stem}'`)[0].values[0][1];
          // console.log(audiopath);
          const audio = new Audio(`./${audiopath}`);
          await playAudio(audio);
          sleep(800)
      }
      voorlezen = false;
    }

};

async function antwoord() {
    // Get the selected radio button
    const selectedOption = document.querySelector('input[name="layout"]:checked');

    if (!selectedOption) {
        return;
    }

    // Check if the selected option is correct
    if (selectedOption.value === String.fromCharCode(64 + correctanswer)) {
        goedfout.innerHTML = "<img src='./img/wdp.jpg' alt='Goed'> Goed zo!";
        audiopath = db.exec(`SELECT * FROM uitspraak WHERE woordref=${woord[0]} AND stem='${stem}'`);
        if (audiopath.length > 0) {
            audiopath = audiopath[0].values[Math.floor(Math.random() * audiopath[0].values.length)][1];
            if (!await fileExists(`./${audiopath}`)) {
                console.error(`Audio file ${audiopath} does not exist for the selected word ${woord[1]} and stem ${stem}.`);
                audiopath = 'audio/jippie.mp3';
            }
        }
        else {
            audiopath = 'audio/jippie.mp3';
            console.error(`No audio found for the selected word ${woord[1]} and stem ${stem}.`);
        }
        console.log(audiopath);
        const audio = new Audio(`./${audiopath}`);
        await playAudio(audio);
    } else {
        goedfout.innerHTML = "<img style='width: 100px; height: auto;' src='./img/opnieuw.png' alt='Fout'> Probeer opnieuw!";
    }

};

async function fileExists(url) {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch (err) {
    return false; // network error, CORS failure, etc.
  }
}

async function gennewwoord() {
      let check = false;
      let plaatje = null;
      while (!check) {
        woord = db.exec("SELECT * FROM woorden ORDER BY RANDOM() LIMIT 1")[0].values[0];
        console.log(woord);
        
        plaatje = db.exec(`SELECT * FROM plaatjes WHERE woordref=${woord[0]} ORDER BY RANDOM() LIMIT 1`)[0].values[0];
        console.log(plaatje);
        check = await fileExists(`./${plaatje[1]}`);
      }
      return plaatje;
}

async function genandereplaatjes() {
    let check = false;
    let anderePlaatjes = null;
    while (!check) {
        anderePlaatjes = db.exec(`SELECT * FROM plaatjes WHERE woordref!=${woord[0]} ORDER BY RANDOM() LIMIT 2`)[0].values;
        console.log(anderePlaatjes);
        check = await fileExists(`./${anderePlaatjes[0][1]}`) && await fileExists(`./${anderePlaatjes[1][1]}`);
    }
    return anderePlaatjes;
}

async function nieuwwoord() {


        const plaatje = await gennewwoord();
        const randomWoord = woord[1];


        const anderePlaatjes = await genandereplaatjes();

        correctanswer = Math.floor(Math.random() * (3 - 1 + 1)) + 1;

        // Reset stuff
        document.querySelectorAll('input[name="layout"]').forEach((input) => {
            input.checked = false;
        });
        goedfout.textContent = "";

        // Outputs

        if (correctanswer === 1) {
          document.getElementById("imgA").style.backgroundImage = `url('./${plaatje[1]}')`;
          document.getElementById("imgB").style.backgroundImage = `url('./${anderePlaatjes[0][1]}')`;
          document.getElementById("imgC").style.backgroundImage = `url('./${anderePlaatjes[1][1]}')`;
        } else if (correctanswer === 2) {
          document.getElementById("imgA").style.backgroundImage = `url('./${anderePlaatjes[0][1]}')`;
          document.getElementById("imgB").style.backgroundImage = `url('./${plaatje[1]}')`;
          document.getElementById("imgC").style.backgroundImage = `url('./${anderePlaatjes[1][1]}')`;
        } else if (correctanswer === 3) {
          document.getElementById("imgA").style.backgroundImage = `url('./${anderePlaatjes[0][1]}')`;
          document.getElementById("imgB").style.backgroundImage = `url('./${anderePlaatjes[1][1]}')`;
          document.getElementById("imgC").style.backgroundImage = `url('./${plaatje[1]}')`;
        }

        thewoord.textContent = randomWoord ?? "Oeps";



};


