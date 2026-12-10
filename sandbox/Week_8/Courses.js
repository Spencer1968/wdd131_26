const enrollStudentBtn = document.querySelector("#enrollStudent");
const dropStudentBtn = document.querySelector("#dropStudent");

const aCourse = {
    code: 'CSE121b',
    name: 'Javascript Language',
    sections: [
        {
            sectionNum: 1, 
            roomNum: 'STC 353', 
            enrolled: 26, 
            days: 'TTh', 
            instructor: 'Bro T'
        },
        {
            sectionNum: 2, 
            roomNum: 'STC 347', 
            enrolled: 28, 
            days: 'TTh', 
            instructor: 'Sis A'
        }
    ],
    enrollStudent: function(num) {
        // Get the section that has sectionNum == num
        const theSection = this.sections.find(section => section.sectionNum === Number(num));
        // increment enrolled
        theSection.enrolled++;
        setSections(this.sections);
    },
    dropStudent: function(num) {
        // Get the section that has sectionNum == num
        const theSection = this.sections.find(section => section.sectionNum === Number(num));
        // increment enrolled
        theSection.enrolled--;
        setSections(this.sections);
    }
};

const anotherCourse = {
    code: 'CSE121b',
    name: 'Javascript Language',
    sections: [
        {
            sectionNum: 10, 
            roomNum: 'STC 353', 
            enrolled: 26, 
            days: 'TTh', 
            instructor: 'Bro T'
        },
        {
            sectionNum: 20, 
            roomNum: 'STC 347', 
            enrolled: 28, 
            days: 'TTh', 
            instructor: 'Sis A'
        }
    ],
    enrollStudent: function(num) {
        // Get the section that has sectionNum == num
        const theSection = this.sections.find(section => section.sectionNum === Number(num));
        // increment enrolled
        theSection.enrolled++;
        setSections(this.sections);
    },
    dropStudent: function(num) {
        // Get the section that has sectionNum == num
        const theSection = this.sections.find(section => section.sectionNum === Number(num));
        // decrement enrolled
        theSection.enrolled--;
        setSections(this.sections);
    }
};

function setHeader(course){
    const nameHeadlineEl = document.querySelector("#courseName");
    const codeHeadlineEl = document.querySelector("#courseCode");
    nameHeadlineEl.textContent = course.name;
    codeHeadlineEl.textContent = course.code;
}

function sectionTemplate(section){
    return `<tr>
          <td>${section.sectionNum}</td>
          <td>${section.roomNum}</td>
          <td>${section.enrolled}</td>
          <td>${section.days}</td>
          <td>${section.instructor}</td>
        </tr>
    `;
}

function setSections(sections){
    const sectionsEl = document.querySelector("#sections");
    const html = sections.map(sectionTemplate);
    sectionsEl.innerHTML = html.join('');
}

enrollStudentBtn.addEventListener('click', () => {
    const sectionNum = document.querySelector("#sectionNumber").value;
    aCourse.enrollStudent(sectionNum);
});
dropStudentBtn.addEventListener('click', () => {
    const sectionNum = document.querySelector("#sectionNumber").value;
    aCourse.dropStudent(sectionNum);
});

setHeader(aCourse);
setSections(aCourse.sections);